import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

// Travel is real game input. Use the long Gallery runner, then stop before the desk.
for (const quality of ["lite", "full"]) {
  test("sprint, release and recover with " + quality + " graphics", async ({ page }) => {
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto("/?quality=" + quality);
    await page.getByText("Solo practice").click();
    await expect(page.locator("aside")).toContainText("Reception");
    await page.getByLabel("Practice location").selectOption({ label: "Corridor" });
    const meter = page.getByRole("meter", { name: "Stamina" });
    await expect(meter).toHaveAttribute("aria-valuenow", "100");
    const rig = page.locator("canvas[data-rig]");
    await expect(rig).toHaveCount(1);
    const energy = async () => Number(await meter.getAttribute("aria-valuenow"));
    const capture = async name => {
      if (!process.env.SPRINT_FRAMES) return;
      await mkdir(process.env.SPRINT_FRAMES, { recursive: true });
      await page.screenshot({ path: process.env.SPRINT_FRAMES + "/" + quality + "-" + name + ".png" });
    };
    // Starting practice normally has the light off.
    if (!(await page.locator("aside").textContent()).includes("Light on"))
      await page.keyboard.press("f");
    await expect(page.locator("aside")).toContainText("Light on");
    await capture("rest");
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    try {
      await expect.poll(energy).toBeLessThan(90);
      await capture("sprint");
    } finally {
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
    }
    await expect.poll(energy).toBe(100);
    await expect(page.locator("aside")).toContainText("Light on");
    await capture("recovered");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 393, height: 820 });
    await page.getByLabel("Practice location").selectOption({ label: "Corridor" });
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    try {
      await expect.poll(energy).toBeLessThan(90);
      await capture("portrait-reduced");
    } finally {
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
    }
    await expect.poll(energy).toBe(100);
    await expect(page.locator("aside")).toContainText("Light on");
    await page.getByText("Leave", { exact: true }).click();
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("winded sprint blocks further running until recovery", async ({ page }) => {
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  await expect(page.locator("aside")).toContainText("Reception");
  await page.getByLabel("Practice location").selectOption({ label: "Corridor" });
  await expect(page.locator("canvas[data-rig]")).toHaveCount(1);
  const energy = async () => Number(await page.getByRole("meter", { name: "Stamina" }).getAttribute("aria-valuenow"));
  // Shuttle between two clear stretches without a rest break long enough to
  // regenerate; the last sprint triggers the server's real tired latch.
  await page.keyboard.down("Shift");
  try {
    for (const [key, remaining] of [["w", 81], ["s", 62], ["w", 43], ["s", 24], ["w", 5]]) {
      await page.keyboard.down(key);
      try { await expect.poll(energy).toBeLessThanOrEqual(remaining); }
      finally { await page.keyboard.up(key); }
    }
    await page.keyboard.down("w");
    try { await expect(page.getByText("Winded · recover to 30%")).toBeVisible(); }
    finally { await page.keyboard.up("w"); }
  } finally { await page.keyboard.up("Shift"); }
  if (process.env.SPRINT_FRAMES) {
    await mkdir(process.env.SPRINT_FRAMES, { recursive: true });
    await page.screenshot({ path: process.env.SPRINT_FRAMES + "/lite-winded.png" });
  }
  await expect.poll(energy).toBe(100);
  await expect(page.getByText("Winded · recover to 30%")).toHaveCount(0);
  await page.getByText("Leave", { exact: true }).click();
});
