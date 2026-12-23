import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { PNG } from "pngjs";

const energy = page => NumberPromise(page.getByRole("meter", { name: "Stamina" }).getAttribute("aria-valuenow"));
async function NumberPromise(p) { return Number(await p); }
function difference(a, b) {
  const x = PNG.sync.read(a), y = PNG.sync.read(b);
  let sum = 0, count = 0;
  for (let j = (x.height * .30)|0; j < x.height * .64; j += 4)
    for (let i = (x.width * .25)|0; i < x.width * .75; i += 4)
      for (let c = 0; c < 3; c++) {
        const k = 4 * (j * x.width + i) + c;
        sum += Math.abs(x.data[k] - y.data[k]);
        count++;
      }
  return sum / count;
}
async function capture(page, name, frames = 2) {
  await page.evaluate(async n => {
    for (let i=0; i<n; i++) await new Promise(requestAnimationFrame);
  }, frames);
  const png = await page.screenshot();
  if (process.env.MOTION_FRAMES) {
    await mkdir(process.env.MOTION_FRAMES, { recursive: true });
    await writeFile(process.env.MOTION_FRAMES + "/" + name + ".png", png);
  }
  return png;
}
async function begin(page, quality, touch = false) {
  await page.goto("/?quality=" + quality);
  await page.getByText("Solo practice").click();
  await expect(page.locator("aside")).toContainText("Reception");
  await page.getByLabel("Practice location").selectOption({ label: "Corridor" });
  await expect(page.locator("canvas[data-rig]")).toHaveCount(1);
  if (!(await page.locator("aside").textContent()).includes("Light on")) {
    if (touch) await page.getByRole("button", { name: "Light", exact: true }).tap();
    else await page.keyboard.press("f");
  }
  await expect(page.locator("aside")).toContainText("Light on");
}

for (const quality of ["lite", "full"]) {
  test("turn, stop, recover and crouch in " + quality + " gameplay", async ({ page }) => {
    const errors = []; page.on("pageerror", e => errors.push(e.message));
    await begin(page, quality);
    const rest = await capture(page, quality + "-rest");
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    let turned;
    try {
      await expect.poll(() => energy(page)).toBeLessThan(94);
      await page.keyboard.down("ArrowRight");
      try { turned = await capture(page, quality + "-turning", 3); }
      finally { await page.keyboard.up("ArrowRight"); }
    } finally {
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
    }
    expect(difference(rest, turned)).toBeGreaterThan(3);
    await expect.poll(() => energy(page)).toBe(100);
    const stopped = await capture(page, quality + "-recovered");
    expect(difference(rest, stopped)).toBeGreaterThan(3);
    await expect(page.locator("aside")).toContainText("Light on");
    await page.getByLabel("Practice location").selectOption({ label: "Body practice" });
    await page.keyboard.down("c");
    await page.keyboard.down("w");
    try { await capture(page, quality + "-crouch-walk", 3); }
    finally {
      await page.keyboard.up("w");
      await page.keyboard.up("c");
    }
    await expect.poll(() => energy(page)).toBe(100);
    await expect(page.locator("aside")).toContainText("Light on");
    await page.getByText("Leave", { exact: true }).click();
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test.describe("touch emulation", () => {
  test.use({ viewport: { width:393,height:820 }, hasTouch:true, isMobile:true, reducedMotion:"reduce" });
  test("portrait multi-touch sprint, release and crouch walk", async ({ page, context }) => {
    const errors = []; page.on("pageerror", e => errors.push(e.message));
    await begin(page, "lite", true);
    const client = await context.newCDPSession(page);
    const point = async (name, id) => {
      const b = await page.getByRole("button", { name, exact:true }).boundingBox();
      expect(b).not.toBeNull();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
    };
    const press = points => client.send("Input.dispatchTouchEvent", { type:"touchStart", touchPoints:points });
    const release = () => client.send("Input.dispatchTouchEvent", { type:"touchEnd", touchPoints:[] });
    await press([await point("Run",1), await point("↑",2)]);
    try {
      await expect.poll(() => energy(page)).toBeLessThan(94);
      await capture(page, "touch-sprint", 1);
    } finally { await release(); }
    await expect.poll(() => energy(page)).toBe(100);
    await press([await point("Low",1), await point("↑",2)]);
    try { await capture(page, "touch-crouch", 3); }
    finally { await release(); }
    await expect.poll(() => energy(page)).toBe(100);
    await expect(page.locator("aside")).toContainText("Light on");
    await page.getByText("Leave", { exact: true }).tap();
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
