// Room 102 entry, search and forced exit from a third seat.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/cover";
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
    const { coverPose } = await import("/shared/cover.js");
    const { aimPoint } = await import("/shared/props.js");
    for (const bed of [false, true]) {
      const s = start([0, 1, 2]),
        [hunter, p, eye] = s.players;
      Object.assign(
        p,
        bed
          ? { x: -8.87, z: 6.39, yaw: Math.PI / 2 }
          : { x: -5.47, z: 2.42, yaw: 0 },
      );
      Object.assign(
        hunter,
        bed
          ? { x: -9.06, z: 7.14, yaw: 0.68 }
          : { x: -4.79, z: 2.45, yaw: 0.68 },
      );
      Object.assign(
        eye,
        bed
          ? { x: -7.52, z: 4.04, yaw: 2.34, pitch: -0.39 }
          : { x: -7.32, z: 4.13, yaw: -0.65, pitch: -0.31 },
      );
      if (!(await scene.prepare(s, eye))) throw Error("prepare");
      const history = snapshots();
      for (let i = -5; i < 65; i++) {
        if (i === 2 || i === 29) {
          const a = action(s, i === 2 ? p : hunter);
          if (!a?.[0].startsWith(i === 2 ? "Hide" : "Search"))
            throw Error("action " + a?.[0]);
          a[1]();
        }
        time += 40;
        const packet = structuredClone(s);
        history.push(packet, time);
        const frame = history.read(time, packet, eye.id);
        document.dispatchEvent(new Event("visibilitychange"));
        scene.render(frame, frame.players[2], eye.yaw, eye.pitch);
        await new Promise(requestAnimationFrame);
        if (i < 0) continue;
        const [h, q] = frame.players;
        const actor = actors.get(p.role).scene,
          root = actors.get(h.role).scene;
        const bone = (r, k) =>
          r.getObjectByName(k).getWorldPosition(new Vector3());
        const goal = aimPoint(frame, h);
        rows.push({
          bed,
          i,
          caught: !!p.caught,
          hidden: p.hidden,
          visible: actor.visible,
          cover: coverPose(q)?.t,
          lag: Math.round(((p.cover?.age || 0) - (q.cover?.age || 0)) * 1000),
          searchLag: Math.round(
            ((h.gesture?.remaining || 0) - (hunter.gesture?.remaining || 0)) *
              1000,
          ),
          lamp: actor.visible && actor.getObjectByName("Field lamp").visible,
          head: bone(actor, "Head").toArray(),
          hips: bone(actor, "Hips").toArray(),
          gap: goal
            ? Math.round(bone(root, "Middle2R").distanceTo(goal) * 1000)
            : null,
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
  assert.equal(data.length, 130);
  if (!process.env.BASELINE)
    for (const r of data) {
      assert.equal(r.lag, 0);
      assert.equal(r.searchLag, 0);
      assert.equal(r.lamp, r.i < 2);
      assert.equal(r.caught, r.i >= 37);
      if (r.i === 37) assert.ok(r.gap < 60);
      if (r.visible) assert.ok(r.head[1] > 0.03);
    }
} finally {
  await browser.close();
}
