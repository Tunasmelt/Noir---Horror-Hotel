import { test, expect } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
test("gallery comparison cancels cleanly and exports three lighting phases", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const quality=process.env.TEST_GRAPHICS==="fast"?"fast":"lite";
  await page.goto("/?quality="+quality);
  const button = page.getByText("Run 60-second gallery test");
  await expect(button).toHaveCount(0);
  await page.getByLabel("Record local performance").check();
  await button.click();
  await page.getByText("Cancel test").click();
  await expect(page.locator("canvas")).toHaveCount(0);
  await button.click();
  const dir = process.env.TEST_SHOTS;
  if (dir) await mkdir(dir, { recursive: true });
  for (const [i, name] of [
    "Team lights",
    "Your light",
    "Lights off",
  ].entries()) {
    await expect(page.locator(".benchStatus")).toContainText(name, {
      timeout: 75000,
    });
    if (dir) await page.screenshot({ path: dir + "/step" + i + ".png" });
  }
  await page.getByText("View performance report").click({ timeout: 50000 });
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("GPU averages");
  await page.setViewportSize({ width: 393, height: 820 });
  expect(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
    true,
  );
  if (dir) await page.screenshot({ path: dir + "/report.png" });
  const pending = page.waitForEvent("download");
  await page.getByText("Save JSON").click();
  const file = await pending;
  if (dir) await file.saveAs(dir + "/result.json");
  const r = JSON.parse(await readFile(await file.path(), "utf8"));
  expect(r.quality).toBe(quality==="fast"?"Fast":"Lite");
  expect(Object.keys(r.areas)).toEqual([
    "Team lights",
    "Your light",
    "Lights off",
  ]);
  expect(r.minPixels).toBe(r.maxPixels);
  expect(r.frames.seconds).toBeGreaterThanOrEqual(60);
  expect(r.inputAck.samples).toBe(0);
  for (const phase of Object.keys(r.areas)) {
    expect(r.areas[phase].seconds).toBeGreaterThanOrEqual(20);
    expect(r.benchmark[phase].status).toBeTruthy();
  }
  expect(errors).toEqual([]);
});
