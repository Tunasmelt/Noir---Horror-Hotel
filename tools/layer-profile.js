// Count scene-root visibility writes, independent of device speed. No draw calls.
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.goto(process.env.NOIR_URL || "http://localhost:3000");
  const metrics = await page.evaluate(async () => {
    const { measure } = await import("/tools/layer-probe.js");
    return measure();
  });
  console.log(JSON.stringify(metrics));
} finally {
  await browser.close();
}
