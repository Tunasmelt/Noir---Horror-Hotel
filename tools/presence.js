import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
const path = process.env.FRAMES || "previews/frames";
await mkdir(path, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on("pageerror", console.error);
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 300));
  });
  await page.goto(process.env.NOIR_URL || "http://localhost:3000");
  await page.evaluate(
    async () =>
      (window.renderShot = await (
        await import("/tools/presence-scene.js")
      ).prepare()),
  );
  for (const i of process.argv.slice(2)) {
    const raw = await page.evaluate((i) => window.renderShot(+i), i);
    await writeFile(
      path + "/" + i.padStart(3, "0") + ".jpg",
      Buffer.from(raw, "base64"),
    );
  }
} finally {
  await browser.close();
}
