// Kitchen doorway for checking a remote beam, without server or game-rule changes.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/observer";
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
  const data = await page.evaluate(async (block) => {
    const { createScene } = await import("/src/engine/scene.js");
    const { start } = await import("/shared/match.js");
    const canvas = document.createElement("canvas");
    let time = 10000,
      seed = 167;
    performance.now = () => time;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

    const { snapshots } = await import("/shared/snapshots.js");
    const { aimPoint, doorFraction } = await import("/shared/props.js");
    const { blocked, visible } = await import("/shared/world.js");
    const { action, resolve } = await import("/shared/match.js");
    const { Vector3 } =
      await import("/node_modules/three/build/three.module.js");
    let actor;
    const scene = createScene(
      canvas,
      true,
      (e) => {
        throw e;
      },
      (_, cast) => {
        actor = cast.get("Detective");
      },
      true,
      true,
    );
    const s = start(block ? [1, 2, 3] : [1, 2]),
      [eye, p] = s.players;
    if (block) Object.assign(s.players[2], { x: 5, z: 5, light: false });
    Object.assign(eye, {
      x: 2.6,
      z: 3.32,
      yaw: -2.77,
      pitch: -0.32,
      light: true,
    });
    Object.assign(p, {
      x: 2.94,
      z: 5.52,
      yaw: -Math.PI / 2,
      pitch: -0.34,
      light: true,
    });
    if (!(await scene.prepare(s, eye))) throw Error("Preparation");
    const buffer = snapshots(),
      rows = [];
    for (let i = -4; i < 48; i++) {
      if (i === 4 || i === 27) action(s, p)[1]();
      time += 40;
      const packet = structuredClone(s);
      buffer.push(packet, time);
      const frame = buffer.read(time, packet, eye.id);
      document.dispatchEvent(new Event("visibilitychange"));
      scene.render(frame, frame.players[0], eye.yaw, eye.pitch);
      await new Promise(requestAnimationFrame);
      if (i >= 0) {
        const pt = aimPoint(s, p);
        const bone = (name) =>
          actor.scene.getObjectByName(name).getWorldPosition(new Vector3());
        const lamp = actor.litLamp;
        const lens = lamp
          .getWorldPosition(new Vector3())
          .addScaledVector(
            lamp.getWorldDirection(new Vector3()),
            0.17 * actor.scene.scale.x,
          );
        const finger = bone(p.gesture?.returnCatch ? "Index3R" : "Middle2R");
        rows.push({
          i,
          fraction: doorFraction(s, 3),
          paused: !!s.swings?.[3]?.blocked,
          lag: Math.round(
            1000 *
              ((frame.players[1].gesture?.remaining || 0) -
                (p.gesture?.remaining || 0)),
          ),
          gap: pt ? Math.round(1000 * finger.distanceTo(pt)) : null,
          rear: bone("FootL").toArray(),
          lead: bone("FootR").toArray(),
          clear: !blocked(s, lens.x, lens.z, 0.012) && visible(s, p, lens),
          calls: scene.workload.calls,
        });
        await window.frame(String(i).padStart(3, "0"), canvas.toDataURL());
      }
      resolve(s, 0.04);
    }
    scene.dispose();
    return rows;
  }, !!process.env.BLOCK);
  console.log(JSON.stringify(data));
  assert.deepEqual(errors, []);
  assert.equal(data.length, 48);
  if (process.env.BLOCK) {
    assert.ok(data[25].paused);
    assert.equal(data[25].fraction, data[27].fraction);
    assert.equal(data[47].fraction, 0);
  }
  assert.ok(data.every((r) => r.lag === 0 && r.clear));
  assert.ok(data[11].gap < 20 && data[34].gap < 20);
} finally {
  await browser.close();
}
