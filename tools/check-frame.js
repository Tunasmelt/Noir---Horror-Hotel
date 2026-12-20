import { chromium } from "playwright";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  let errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 900));
  });
  await p.goto("http://127.0.0.1:" + (process.env.PORT || 3000) + "/");
  await p.evaluate(
    async ([lite, module]) => {
      window.frame = await (await import(module)).cameraRig(lite);
    },
    [!!process.env.LITE, process.env.MODULE || "/tools/camera.js"],
  );
  for (const [tag, options] of Object.entries(
    JSON.parse(
      process.env.SHOTS ||
        '{"hall":{"cast":true},"desk":{"view":0},"dark":{"cast":true,"dark":true,"beam":true}}',
    ),
  )) {
    const jpg = await p.evaluate((opts) => window.frame(opts), options);
    fs.writeFileSync(
      (process.env.PREFIX || "/tmp/") + tag + ".jpg",
      Buffer.from(jpg, "base64"),
    );
    console.log(tag, jpg.length);
  }
  if (errors.length) throw Error(errors.join("\n").slice(0, 1200));
} finally {
  await b.close();
}
