// Injured movement from the player and a teammate.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/injury";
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
  const data = await page.evaluate(async (sample) => {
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
      true,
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
    const { captureState } = await import("/shared/partner.js");
    const rows = [];
    for (const remote of [false, true]) {
      const s = start([0, 1, 2]),
        [hunter, p, watch] = s.players,
        eye = remote ? watch : p;
      Object.assign(hunter, { x: 0, z: -8 });
      Object.assign(p, { x: 0, z: 6.7, yaw: 0, pitch: -0.35, caught: true });
      captureState(p, false);
      Object.assign(watch, {
        x: -2.55,
        z: 5.25,
        yaw: -Math.PI / 2,
        pitch: -0.34,
        light: true,
      });
      if (!(await scene.prepare(s, eye))) throw Error("prepare");
      for (let i = -4; i < 72; i++) {
        const low = i >= 13 && i < 56;
        const yaw = Math.min(1, Math.max(0, (i - 37) / 9)) * 0.46;
        move(
          s,
          p,
          {
            yaw,
            pitch: -0.35,
            x: 0,
            z: i >= 1 && (i < 36 || i >= 45) && i < 67 ? -1 : 0,
            run: true,
            low,
            light: true,
          },
          0.05,
        );
        time += 50;
        if (
          !sample ||
          i < 0 ||
          [
            0, 8, 12, 15, 18, 22, 26, 29, 33, 37, 42, 47, 51, 55, 56, 60, 64,
            71,
          ].includes(i)
        ) {
          document.dispatchEvent(new Event("visibilitychange"));
          scene.render(s, eye, eye.yaw, eye.pitch);
          await new Promise(requestAnimationFrame);
          if (i >= 0) {
            rows.push({
              remote,
              i,
              motion: p.motion,
              light: p.light,
              position: [p.x, p.z],
              yaw: p.yaw,
              eye: worldCamera.position.toArray(),
            });
            await window.frame(
              String(rows.length - 1).padStart(3, "0"),
              canvas.toDataURL(),
            );
          }
        }
        if (i >= 0) resolve(s, 0.05);
      }
    }
    scene.dispose();
    return rows;
  }, process.env.SAMPLE);
  console.log(JSON.stringify(data));
  assert.deepEqual(errors, []);
  for (const r of data) {
    assert.equal(r.light, !(r.i >= 13 && r.i < 56));
    assert.notEqual(r.motion, "Sprint");
  }
} finally {
  await browser.close();
}
