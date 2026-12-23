import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { PNG } from "pngjs";

function difference(a, b) {
  const x = PNG.sync.read(a), y = PNG.sync.read(b);
  let sum = 0, count = 0;
  // Sample the central hotel view, away from HUD text and touch controls.
  for (let j = (x.height * .25)|0; j < x.height * .65; j += 3)
    for (let i = (x.width * .25)|0; i < x.width * .75; i += 3) {
      const k = 4 * (j * x.width + i);
      for (let c = 0; c < 3; c++) { sum += Math.abs(x.data[k+c] - y.data[k+c]); count++; }
    }
  return sum / count;
}

for (const quality of ["lite", "full"]) {
  test("crouch and corner peek in " + quality + " gameplay", async ({ page }) => {
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto("/?quality=" + quality);
    await page.getByText("Solo practice").click();
    await expect(page.locator("aside")).toContainText("Reception");
    await page.getByLabel("Practice location").selectOption({ label: "Corridor" });
    await expect(page.locator("canvas[data-rig]")).toHaveCount(1);
    if (!(await page.locator("aside").textContent()).includes("Light on"))
      await page.keyboard.press("f");
    await expect(page.locator("aside")).toContainText("Light on");
    const meter = page.getByRole("meter", { name: "Stamina" });
    const capture = async (name) => {
      // Allow the actual render loop to issue frames with the held input.
      await page.evaluate(async () => {
        for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame);
      });
      const png = await page.screenshot();
      if (process.env.POSTURE_FRAMES) {
        await mkdir(process.env.POSTURE_FRAMES, { recursive: true });
        await writeFile(process.env.POSTURE_FRAMES + "/" + quality + "-" + name + ".png", png);
      }
      return png;
    };
    const standing = await capture("standing");
    await page.keyboard.down("c");
    try {
      const crouched = await capture("crouched");
      expect(difference(standing, crouched)).toBeGreaterThan(3);
      await page.keyboard.down("q");
      const left = await capture("left");
      await page.keyboard.up("q");
      await page.keyboard.down("r");
      const right = await capture("right");
      await page.keyboard.up("r");
      expect(difference(left, right)).toBeGreaterThan(3);
      await page.keyboard.down("w");
      await page.keyboard.down("Shift");
      try { await capture("sneak"); }
      finally { await page.keyboard.up("Shift"); await page.keyboard.up("w"); }
      await expect(meter).toHaveAttribute("aria-valuenow", "100");
    } finally {
      await page.keyboard.up("q");
      await page.keyboard.up("r");
      await page.keyboard.up("c");
    }
    await expect(page.locator("aside")).toContainText("Light on");
    if (quality === "lite") {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 393, height: 820 });
      await page.getByLabel("Practice location").selectOption({ label: "Corridor" });
      await page.keyboard.down("c");
      await page.keyboard.down("r");
      try { await capture("portrait-reduced"); }
      finally { await page.keyboard.up("c"); await page.keyboard.up("r"); }
    }
    await page.getByText("Leave", { exact: true }).click();
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
