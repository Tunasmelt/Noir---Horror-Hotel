import { chromium } from "playwright";
import { writeFile, mkdir } from "node:fs/promises";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage();
  page.on("pageerror", (e) => console.error(e));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text().slice(0, 900));
  });
  await page.goto(process.env.NOIR_URL || "http://localhost:3000");
  const save = async (file, buffer) =>
    writeFile(file, Buffer.from(buffer, "base64"));
  if (process.argv[2] === "faces") {
    const dir = process.env.FRAMES || "previews/faces";
    await mkdir(dir, { recursive: true });
    await page.evaluate(
      async () =>
        (window.portrait = await (
          await import("/tools/portrait.js")
        ).cameraRig(location.search.includes("lite"))),
    );
    for (const role of [
      "Detective",
      "Hacker",
      "Medic",
      "Insider",
      "Journalist",
      "Silencer",
    ]) {
      const data = await page.evaluate(
        (role) => window.portrait({ role }),
        role,
      );
      await save(dir + "/" + role + ".jpg", data);
    }
  } else if (process.argv[2] === "feeds") {
    await mkdir("public/feeds", { recursive: true });
    const images = await page.evaluate(async () => {
      const render = await (await import("/tools/grip-review.js")).review(true);
      return [18, 460, 470, 410, 490, 510].map(render);
    });
    for (const [index, data] of images.entries())
      await save("public/feeds/" + index + ".jpg", data);
  } else if (process.argv[2] === "audit") {
    const data = await page.evaluate(async () =>
      (await import("/tools/scene-audit.js")).audit(),
    );
    await writeFile("assets/scene-inventory.json", JSON.stringify(data));
    console.log(data.counts, data.instances.length);
  } else if (process.argv[2] === "props") {
    await save(
      "previews/Hotel-props.jpg",
      await page.evaluate(async () =>
        (await import("/tools/prop-review.js")).contactSheet(),
      ),
    );
  } else {
    const dir = process.env.FRAMES || "previews/frames";
    await mkdir(dir, { recursive: true });
    await page.evaluate(async () => {
      window.frame = await (await import("/tools/grip-review.js")).review();
    });
    const ids = process.argv.slice(2).length
      ? process.argv.slice(2).map(Number)
      : Array.from({ length: 200 }, (_, i) => i);
    for (const i of ids)
      await save(
        dir + "/" + String(i).padStart(3, "0") + ".jpg",
        await page.evaluate((i) => window.frame(i), i),
      );
  }
} finally {
  await b.close();
}
