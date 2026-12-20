// Capture and rescue from the fourth seat.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/assist";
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

    const { snapshots } = await import("/shared/snapshots.js");
    const { action, resolve } = await import("/shared/match.js");
    const { Vector3 } =
      await import("/node_modules/three/build/three.module.js");
    let actors;
    const scene = createScene(
      canvas,
      true,
      (e) => {
        throw e;
      },
      (_, cast) => {
        actors = cast;
      },
      true,
      true,
    );
    const rows = [];
    for (const capture of [true, false]) {
      const s = start([0, 1, 2, 3]),
        [hunter, target, helper, eye] = s.players;
      const a = capture ? hunter : helper;
      Object.assign(eye, {
        x: -2.18,
        z: 5.43,
        yaw: -Math.PI / 2,
        pitch: -0.29,
        light: true,
      });
      Object.assign(capture ? helper : hunter, { x: 0, z: -8 });
      Object.assign(a, { x: 0, z: 6, yaw: 0 });
      Object.assign(target, {
        x: 0,
        z: 4.88,
        yaw: 0,
        caught: !capture,
        light: capture,
      });
      if (!(await scene.prepare(s, eye))) throw Error("prepare");
      const history = snapshots();
      for (let i = -7; i < 30; i++) {
        if (i === 4) {
          const use = action(s, a);
          if (use?.[0] !== (capture ? "Capture" : "Rescue"))
            throw Error(use?.[0]);
          use[1]();
        }
        time += 40;
        const packet = structuredClone(s);
        history.push(packet, time);
        const frame = history.read(time, packet, eye.id);
        document.dispatchEvent(new Event("visibilitychange"));
        scene.render(frame, frame.players[3], eye.yaw, eye.pitch);
        await new Promise(requestAnimationFrame);
        if (i < 0) continue;
        const root = actors.get(a.role).scene;
        const bone = (r, k) =>
          r.getObjectByName(k).getWorldPosition(new Vector3()).toArray();
        const b = actors.get(target.role).scene;
        const q = frame.players[a.id];
        rows.push({
          capture,
          i,
          caught: target.caught,
          assist: !!a.gesture,
          lag: Math.round(
            ((q.gesture?.remaining || 0) - (a.gesture?.remaining || 0)) * 1000,
          ),
          lamp: root.getObjectByName("Field lamp").visible,
          lens: root.getObjectByName("Lamp lens").material.emissiveIntensity,
          hand: ["R", "L"].map((k) => bone(root, "Middle2" + k)),
          shoulder: ["R", "L"].map((k) => bone(b, "Arm" + k)),
          hip: bone(root, "Hips"),
          target: bone(b, "Hips"),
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
  assert.equal(data.length, 60);
  if (!process.env.BASELINE)
    for (const r of data) {
      assert.equal(r.lag, 0);
      assert.equal(r.lamp, !r.assist);
      if (r.assist) assert.equal(r.lens, 0);
      assert.equal(r.caught, r.capture ? r.i >= 12 : r.i < 14);
    }
} finally {
  await browser.close();
}
