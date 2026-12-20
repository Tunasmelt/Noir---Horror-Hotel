// Capture, rescue and an interrupted reach from both sides.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/first-assist";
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
    const { action, resolve } = await import("/shared/match.js");
    const { lamp } = await import("/shared/battery.js");
    const { snapshots } = await import("/shared/snapshots.js");
    const rows = [];
    for (const mode of ["capture", "rescue", "taken", "saved", "miss"]) {
      const s = start([0, 1, 2]),
        [hunter, target, helper] = s.players;
      const capture = ["capture", "taken", "miss"].includes(mode);
      const a = capture ? hunter : helper;
      const eye = ["taken", "saved"].includes(mode) ? target : a;
      Object.assign(capture ? helper : hunter, { x: 0, z: -8 });
      Object.assign(a, {
        x: 0,
        z: 6,
        yaw: 0,
        pitch: capture ? -0.24 : -0.54,
        light: true,
      });
      Object.assign(target, {
        x: 0.15,
        z: 4.88,
        yaw: Math.PI,
        pitch: -0.2,
        caught: !capture,
        motion: capture ? "Idle" : "Captured",
        light: capture,
      });
      if (!(await scene.prepare(s, eye))) throw Error("prepare");
      const history = snapshots();
      for (let i = -4; i < 30; i++) {
        if (i === 4) {
          const use = action(s, a);
          if (use?.[0] !== (capture ? "Capture" : "Rescue"))
            throw Error(use?.[0]);
          use[1]();
        }
        if (i === 9 && mode === "miss") target.z = 4.23;
        for (const p of [a, target]) lamp(p, true, 0.04);
        time += 40;
        const packet = structuredClone(s);
        history.push(packet, time);
        const frame = history.read(time, packet, eye.id);
        if (
          !sample ||
          i < 0 ||
          [0, 6, 8, 10, 12, 14, 16, 19, 22, 26, 29].includes(i)
        ) {
          document.dispatchEvent(new Event("visibilitychange"));
          scene.render(frame, frame.players[eye.id], eye.yaw, eye.pitch);
          await new Promise(requestAnimationFrame);
          if (i >= 0) {
            rows.push({
              mode,
              i,
              caught: target.caught,
              active: !!a.gesture,
              light: eye.light,
              eye: worldCamera.position.toArray(),
              pitch: worldCamera.rotation.x,
            });
            await window.frame(
              String(rows.length - 1).padStart(3, "0"),
              canvas.toDataURL(),
            );
          }
        }
        resolve(s, 0.04);
      }
    }
    scene.dispose();
    return rows;
  }, process.env.SAMPLE);
  console.log(JSON.stringify(data));
  assert.deepEqual(errors, []);
  for (const r of data) {
    if (r.i === 29) {
      assert.equal(r.caught, ["capture", "taken"].includes(r.mode));
      assert.equal(r.light, r.mode !== "taken");
      assert.equal(r.active, false);
    }
    if (r.active && ["capture", "rescue", "miss"].includes(r.mode))
      assert.equal(r.light, false);
  }
} finally {
  await browser.close();
}
