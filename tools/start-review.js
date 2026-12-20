import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
const dir = process.env.FRAMES || "previews/start";
await mkdir(dir, { recursive: true });
try {
  for (const [quality, width, height] of [
    ["lite", 393, 820],
    ["full", 960, 540],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: quality === "lite",
      isMobile: quality === "lite",
      reducedMotion: quality === "lite" ? "reduce" : "no-preference",
    });
    page.on("pageerror", (e) => console.log(e.message));
    let release;
    const gate = new Promise((r) => (release = r));
    await page.route("**/Detective.glb", async (route) => {
      await gate;
      await route.continue();
    });
    await page.goto(
      (process.env.NOIR_URL || "http://localhost:3000/") +
        "?quality=" +
        quality,
    );
    await page.getByText("Solo practice").click();
    await page.locator(".arrival").waitFor();
    await page.screenshot({ path: dir + "/" + quality + "-loading.png" });
    release();
    await page.locator("aside").waitFor({ timeout: 90000 });
    const canvas = page.locator("canvas");
    console.log(
      JSON.stringify({
        quality,
        width,
        height,
        rig: await canvas.getAttribute("data-rig"),
        includingArtificialDelayMs:
          await canvas.getAttribute("data-prepared-ms"),
      }),
    );
    await page.screenshot({ path: dir + "/" + quality + "-ready.png" });
    await page.close();
  }
} finally {
  await browser.close();
}
