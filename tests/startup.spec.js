import { test, expect } from "@playwright/test";
for (const quality of ["lite", "full"])
  test(
    "delayed " + quality + " hands gate the first playable frame",
    async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const url =
        "**/hands" + (quality === "lite" ? "-lite" : "") + "/Detective.glb";
      let release, started;
      const pending = new Promise((r) => (release = r)),
        request = new Promise((r) => (started = r));
      await page.route(url, async (route) => {
        started();
        await pending;
        await route.continue();
      });
      await page.goto("/?quality=" + quality);
      await page.getByText("Solo practice").click();
      await request;
      try {
        await expect(page.getByRole("status")).toContainText("Preparing");
        expect((await page.locator(".arrival").boundingBox()).width).toBe(
          page.viewportSize().width,
        );
        await expect(page.locator("aside")).toHaveCount(0);
        await expect(page.locator("canvas")).toHaveCSS("visibility", "hidden");
        await page.keyboard.press("f");
      } finally {
        release();
      }
      await expect(page.locator("aside")).toContainText("Light off");
      await expect(page.locator("canvas")).toBeVisible();
      await expect(page.locator("canvas")).toHaveAttribute(
        "data-rig",
        "Detective",
      );
      await page.getByText("Leave", { exact: true }).click();
      expect(errors).toEqual([]);
    },
  );
test("failed hand download keeps Leave usable and a fresh practice can recover", async ({
  page,
}) => {
  await page.route("**/hands-lite/Detective.glb", (route) => route.abort(), {
    times: 1,
  });
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  await expect(page.getByRole("alert")).toContainText("Could not load");
  await expect(page.locator("canvas")).toBeHidden();
  await page.getByText("Leave", { exact: true }).click();
  await page.getByText("Solo practice").click();
  await expect(page.locator("aside")).toContainText("Reception");
  await expect(page.locator("canvas")).toHaveAttribute("data-rig", "Detective");
});
test("leave during hand preparation discards stale loads", async ({ page }) => {
  let release, started;
  const pending = new Promise((r) => (release = r)),
    request = new Promise((r) => (started = r));
  await page.route("**/hands-lite/Detective.glb", async (route) => {
    started();
    await pending;
    await route.continue();
  });
  await page.goto("/?quality=lite");
  await page.getByText("Solo practice").click();
  await request;
  try {
    await page.getByText("Leave", { exact: true }).click();
    await expect(page.locator("canvas")).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.getByText("Solo practice")).toBeVisible();
});
