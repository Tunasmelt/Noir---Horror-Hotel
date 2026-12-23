// Scripted observer comparison of a room record and a basement battery.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/collect";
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
    reducedMotion: process.env.REDUCED === "1" ? "reduce" : "no-preference",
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
    let actor, world;
    const scene = createScene(
      canvas,
      true,
      (e) => {
        throw e;
      },
      (_, cast) => {
        world = _;
        actor = cast.get("Detective");
      },
      true,
      true,
    );
    const rows = [];
    for (const cell of [false, true]) {
      const s = start([1, 2]),
        [eye, p] = s.players;
      const x = cell ? -42.57 : -11,
        z = cell ? -3.36 : 3.16;
      Object.assign(eye, {
        x: x - (cell ? 1.94 : 1.39),
        z: z + (cell ? 0.72 : 0.26),
        yaw: cell ? -1.02 : -1.08,
        pitch: -0.31,
        light: true,
      });
      Object.assign(p, {
        x,
        z,
        yaw: 0,
        pitch: -0.46,
        battery: 12,
        light: true,
      });
      if (!cell && !(await scene.prepare(s, eye))) throw Error("Preparation");
      const history = snapshots();
      let mesh;
      for (let i = -4; i < 29; i++) {
        if (i === 4) {
          const a = action(s, p);
          if (a?.[0] !== (cell ? "Take battery" : "Collect record"))
            throw Error("Wrong action " + a?.[0]);
          a[1]();
        }
        time += 40;
        const packet = structuredClone(s);
        history.push(packet, time);
        const frame = history.read(time, packet, eye.id);
        document.dispatchEvent(new Event("visibilitychange"));
        scene.render(frame, frame.players[0], eye.yaw, eye.pitch);
        await new Promise(requestAnimationFrame);
        if (i < 0) continue;
        if (!mesh)
          world.traverse((o) => {
            if (
              o.position.distanceTo(
                new Vector3(x, cell ? 0.656 : 0.96, cell ? -4.4 : 2.14),
              ) < 0.001 &&
              o.visible
            )
              mesh = o;
          });
        const q = frame.players[1];
        const bone = (name) =>
          actor.scene.getObjectByName(name).getWorldPosition(new Vector3());
        const pad = bone("Middle2R");
        const pt = p.gesture?.target;
        const id = rows.length;
        rows.push({
          id,
          i,
          cell,
          awarded: !!s.found.length || !!s.taken.length,
          visible: mesh?.visible,
          scale: mesh?.scale.x,
          lag: Math.round(
            ((q.gesture?.remaining || 0) - (p.gesture?.remaining || 0)) * 1000,
          ),
          gap: pt ? Math.round(pad.distanceTo(pt) * 1000) : null,
          hand: pad.toArray(),
          hip: bone("Hips").toArray(),
        });
        await window.frame(String(id).padStart(3, "0"), canvas.toDataURL());
        resolve(s, 0.04);
      }
    }
    scene.dispose();
    return rows;
  });
  console.log(JSON.stringify(data));
  assert.deepEqual(errors, []);
  assert.equal(data.length, 58);
  if (!process.env.BASELINE)
    for (const r of data) {
      assert.equal(r.lag, 0);
      assert.equal(r.awarded, r.i >= 13);
      assert.equal(r.visible, r.i < 24);
    }
} finally {
  await browser.close();
}
