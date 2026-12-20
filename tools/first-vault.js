// First-person Reception and Kitchen vault replay.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/first-vault";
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
    reducedMotion: process.env.REDUCED ? "reduce" : "no-preference",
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

    let worldCamera;
    const scene = createScene(
      canvas,
      false,
      (e) => {
        throw e;
      },
      (_, cast, camera) => {
        worldCamera = camera;
      },
      true,
      true,
    );
    const { move } = await import("/shared/movement.js");
    const { resolve } = await import("/shared/match.js");
    const rows = [];
    for (const fast of [false, true]) {
      const s = start([0, 1]),
        [hunter, p] = s.players;
      const x = fast ? 9.75 : 0,
        z = fast ? 5.6 : -6.5;
      Object.assign(hunter, { x: -8, z: 4 });
      Object.assign(p, {
        x,
        z: z + (fast ? 1.33 : 1.04),
        yaw: 0,
        pitch: -0.46,
        light: true,
      });
      if (!(await scene.prepare(s, p))) throw Error("prepare");
      for (let i = -6; i < 32; i++) {
        if (i >= 4) {
          if (i === 4 && fast) p.boost = 1;
          move(
            s,
            p,
            {
              yaw: 0,
              pitch: -0.46,
              x: 0,
              z: i === 4 && fast ? -1 : 0,
              run: fast,
              vault: i === 4,
              light: true,
            },
            0.04,
          );
        }
        time += 40;
        document.dispatchEvent(new Event("visibilitychange"));
        scene.render(s, p, p.yaw, p.pitch);
        await new Promise(requestAnimationFrame);
        if (i < 0) continue;
        rows.push({
          fast,
          i,
          t: p.vault?.t,
          light: p.light,
          eye: worldCamera.position.toArray(),
          pitch: worldCamera.rotation.x,
          landings: p.landings || 0,
        });
        await window.frame(
          String(rows.length - 1).padStart(3, "0"),
          canvas.toDataURL(),
        );
        resolve(s, 0.04);
      }
    }
    scene.dispose();
    return rows;
  });
  console.log(JSON.stringify(data));
  assert.deepEqual(errors, []);
  assert.equal(data.length, 64);
  if (!process.env.BASELINE)
    for (const r of data) {
      assert.equal(r.light, r.t == null);
      if (r.i === 31) assert.equal(r.landings, 1);
      assert.ok(r.eye[1] <= 2.111);
      if (process.env.REDUCED) {
        assert.equal(r.pitch, -0.46);
        assert.ok(r.eye[1] >= 1.62);
      }
    }
} finally {
  await browser.close();
}
