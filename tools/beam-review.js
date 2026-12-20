// Fixed 25 Hz local simulation. Render offline so slow hardware cannot change
// the gait, camera angles or timing of the beam sweep between revisions.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/beam";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  await page.goto(
    (process.env.NOIR_URL || "http://localhost:3000") + "/?quality=lite",
  );
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.exposeFunction("saveFrame", async (i, url) =>
    writeFile(
      dir + "/" + String(i).padStart(3, "0") + ".png",
      Buffer.from(url.split(",")[1], "base64"),
    ),
  );
  const runs = await page.evaluate(async () => {
    const { createScene } = await import("/src/engine/scene.js");
    const { start, resolve } = await import("/shared/match.js");
    const { move } = await import("/shared/movement.js");
    const canvas = document.createElement("canvas");
    let time = 10000,
      seed = 165;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    performance.now = () => time;
    const scene = createScene(
      canvas,
      true,
      (err) => {
        throw err;
      },
      undefined,
      true,
    );
    const s = start([1, 2, 3, 4, 5, 6]);
    s.time = 890;
    const [hunter, left, p, right, a, b] = s.players;
    Object.assign(hunter, { z: -5.5, x: 0 });
    Object.assign(left, { x: -2.2, z: 5.7 });
    Object.assign(right, { x: 2.1, z: 4.6 });
    Object.assign(a, { x: -1.05, z: 4.7 });
    Object.assign(b, { x: 1.04, z: 5.35 });
    if (!(await scene.prepare(s, p))) throw Error("Rig preparation failed");
    const counts = [];
    for (let i = -5; i < 125; i++) {
      const t = Math.max(0, i) * 0.04;
      for (const q of s.players) {
        const self = q === p;
        const yaw = self
          ? 0.34 * Math.sin(1.38 * t - 0.4)
          : q.hunter
            ? Math.PI
            : q === a || q === b
              ? 0.13 * Math.sin(2 * t + q.id)
              : 0.7 * Math.sin(1.7 * t + q.id);
        const walking =
          i >= 0 &&
          (self
            ? t > 0.6 && t < 1.88
            : q.hunter
              ? t > 2.65 && t < 4.2
              : q === a
                ? t < 2.8
                : q === b
                  ? t > 0.55 && t < 2.85
                  : false);
        move(
          s,
          q,
          {
            x: 0,
            z: walking ? -1 : 0,
            yaw,
            pitch: self
              ? -0.085 + 0.045 * Math.sin(t * 2)
              : 0.26 * Math.sin(t * 2.7 + q.id),
            low: q === left && t > 1 && t < 3.7,
            light: !q.hunter && !(q === b && t > 2 && t < 3),
          },
          0.04,
        );
      }
      resolve(s, 0.04);
      time += 40;
      // Hold resolution fixed for the offline image comparison.
      document.dispatchEvent(new Event("visibilitychange"));
      scene.render(s, p, p.yaw, p.pitch);
      if (i >= 0) {
        counts.push(scene.workload.triangles);
        await window.saveFrame(i, canvas.toDataURL());
      }
      await new Promise(requestAnimationFrame);
    }
    scene.dispose();
    return counts;
  });
  assert.deepEqual(errors, []);
  assert.equal(runs.length, 125);
  console.log(
    JSON.stringify({
      frames: runs.length,
      seconds: 5,
      triangles: runs.reduce((a, b) => a + b, 0),
      min: Math.min(...runs),
      max: Math.max(...runs),
    }),
  );
} finally {
  await browser.close();
}
