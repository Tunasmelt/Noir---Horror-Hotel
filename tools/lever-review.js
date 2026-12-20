// Kitchen doorway for checking a remote beam, without server or game-rule changes.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/lever";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: {
      width: process.env.PORTRAIT ? 393 : 640,
      height: process.env.PORTRAIT ? 820 : 360,
    },
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error" && /shader|WebGL/i.test(e.text()))
      errors.push(e.text());
  });
  await page.goto(
    (process.env.NOIR_URL || "http://localhost:3000") +
      "/?quality=" +
      (process.env.QUALITY === "full" ? "full" : "lite"),
  );
  await page.exposeFunction("frame", async (name, url) =>
    writeFile(
      dir + "/" + name + ".png",
      Buffer.from(url.split(",")[1], "base64"),
    ),
  );
  const data = await page.evaluate(async () => {
    const { createScene } = await import("/src/engine/scene.js");
    const { start } = await import("/shared/match.js");
    const canvas = document.createElement("canvas");
    let time = 10000,
      seed = 167;
    performance.now = () => time;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

    const scene = createScene(
      canvas,
      false,
      (e) => {
        throw e;
      },
      undefined,
      true,
      true,
    );
    const { action, resolve } = await import("/shared/match.js");
    const { aimPoint, doorFraction } = await import("/shared/props.js");
    const { gesture } = await import("/shared/gestures.js");
    const rows = [];
    for (const side of [-1, 1]) {
      const s = start([1, 2]);
      const [hunter, p] = s.players;
      Object.assign(hunter, { x: -8, z: 4 });
      Object.assign(p, {
        x: 4 + side * 1.08,
        z: 5.52,
        yaw: (side * Math.PI) / 2,
        pitch: -0.56,
        light: true,
      });
      if (side === -1 && !(await scene.prepare(s, p)))
        throw Error("Preparation failed");
      for (let i = -3; i < 46; i++) {
        if (i === 4 || i === 26) {
          const choice = action(s, p);
          if (choice?.[0] !== (i === 4 ? "Open door" : "Close door"))
            throw Error("Wrong interaction " + choice?.[0]);
          choice[1]();
        }
        // Turn from the lever to the jamb release before closing.
        p.yaw =
          (side * Math.PI) / 2 -
          Math.sign(-side) * Math.min(1, Math.max(0, (i - 20) / 6)) * 0.52;
        time += 40;
        document.dispatchEvent(new Event("visibilitychange"));
        scene.render(s, p, p.yaw, p.pitch);
        await new Promise(requestAnimationFrame);
        if (i >= 0) {
          const id = rows.length;
          await window.frame(String(id).padStart(3, "0"), canvas.toDataURL());
          rows.push({
            id,
            side,
            i,
            fraction: doorFraction(s, 3),
            reach: gesture(p).reach,
            point: aimPoint(s, p),
            calls: scene.workload.calls,
          });
        }
        resolve(s, 0.04);
      }
    }
    scene.dispose();
    return rows;
  });
  console.log(JSON.stringify(data));
  assert.equal(data.length, 92);
  assert.deepEqual(errors, []);
  for (const start of [0, 46]) {
    assert.equal(data[start + 11].reach, 1);
    assert.equal(data[start + 22].fraction, 1);
    assert.equal(data[start + 45].fraction, 0);
  }
} finally {
  await browser.close();
}
