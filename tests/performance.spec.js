import { test, expect } from "@playwright/test";
import { readFile, mkdir } from "node:fs/promises";
test.use({
  viewport: { width: 393, height: 820 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: "reduce",
});
test("phone performance report is opt-in, survives rotation and exports local area data", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const capture = async (id) => {
    if (process.env.PROFILE_FRAMES) {
      await mkdir(process.env.PROFILE_FRAMES, { recursive: true });
      await page.screenshot({
        path: process.env.PROFILE_FRAMES + "/" + id + ".png",
      });
    }
  };
  await page.goto("/?quality=lite");
  const opt = page.getByLabel("Record local performance");
  await expect(opt).not.toBeChecked();
  await opt.check();
  await page.getByText("Solo practice").tap();
  await expect(page.getByTestId("frame-stats")).toContainText("fps");
  await capture("phone");
  const choose = page.getByLabel("Practice location");
  for (const name of [
    "Kitchen passage",
    "Basement",
    "North catwalk",
    "Courtyard",
  ]) {
    await choose.selectOption({ label: name });
    await expect(page.locator("aside small:first-child")).toContainText(
      { "Kitchen passage": "Kitchen", "North catwalk": "Rooftop" }[name] ||
        name,
    );
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  }
  await page.setViewportSize({ width: 820, height: 393 });
  await expect(page.locator("canvas")).toHaveCSS("width", "820px");
  await capture("landscape");
  await page.getByText("Leave", { exact: true }).tap();
  await page.getByRole("button", { name: "View performance report" }).tap();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.setViewportSize({ width: 393, height: 820 });
  await expect(dialog).toContainText("Rooftop");
  await dialog.getByText("Rendering and active time").tap();
  await expect(dialog).toContainText("triangles");
  expect(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
    true,
  );
  await expect(dialog.getByTestId("gpu-cost")).toContainText("GPU");
  await capture("report");
  const download = page.waitForEvent("download");
  await dialog.getByText("Save JSON").tap();
  const file = await download;
  const r = JSON.parse(await readFile(await file.path(), "utf8"));
  expect(Object.keys(r.areas)).toEqual([
    "Reception",
    "Kitchen",
    "Basement",
    "Rooftop",
    "Courtyard",
  ]);
  expect(r.frames.samples).toBeGreaterThan(5);
  expect(r.frames.work.samples).toBe(r.frames.samples);
  expect(r.frames.work.meanCalls).toBeGreaterThan(0);
  expect(r.areas.Reception.work.meanTriangles).toBeGreaterThan(0);
  expect(["sampled", "unavailable", "no valid samples"]).toContain(
    r.gpu.status,
  );
  if (r.gpu.samples) {
    expect(r.gpu.worldMs).toBeGreaterThanOrEqual(0);
    expect(r.gpu.handsMs).toBeGreaterThanOrEqual(0);
  }
  expect(r.inputAck.samples).toBe(0);
  expect(JSON.stringify(r)).not.toMatch(/token|socket|session|code/i);
  if (process.env.PROFILE_FRAMES)
    await file.saveAs(process.env.PROFILE_FRAMES + "/practice.json");
  await dialog.getByText("Close").tap();
  await expect(dialog).not.toBeVisible();
  expect(errors).toEqual([]);
});
