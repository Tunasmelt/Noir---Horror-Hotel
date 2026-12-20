// Teammate vault comparison at Reception and the Kitchen island.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/vault";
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
    const { resolve } = await import("/shared/match.js");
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
    const { move } = await import("/shared/movement.js");
    for (const fast of [false, true]) {
      const s = start([0, 1]),
        [eye, p] = s.players;
      const x = fast ? 9.75 : 0,
        z = fast ? 5.6 : -6.5;
      Object.assign(eye, {
        x: x + 2.92,
        z: z + 0.84,
        yaw: 1.29,
        pitch: -0.11,
        light: true,
      });
      Object.assign(p, { x, z: z + (fast ? 1.33 : 1.04), yaw: 0, light: true });
      if (!(await scene.prepare(s, eye))) throw Error("prepare");
      const history = snapshots();
      for (let i = -5; i < 34; i++) {
        if (i >= 4) {
          if (i === 4 && fast) p.boost = 1;
          move(
            s,
            p,
            {
              yaw: 0,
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
        const packet = structuredClone(s);
        history.push(packet, time);
        const frame = history.read(time, packet, eye.id),
          q = frame.players[1];
        document.dispatchEvent(new Event("visibilitychange"));
        scene.render(frame, frame.players[0], eye.yaw, eye.pitch);
        await new Promise(requestAnimationFrame);
        if (i < 0) continue;
        const actor = actors.get(p.role).scene;
        const bone = (k) =>
          actor.getObjectByName(k).getWorldPosition(new Vector3()).toArray();
        rows.push({
          fast,
          i,
          t: q.vault?.t,
          server: p.vault?.t,
          lamp: actor.getObjectByName("Field lamp").visible,
          light: actor.getObjectByName("Lamp lens").material.emissiveIntensity,
          head: bone("Head"),
          hips: bone("Hips"),
          arms: ["R", "L"].map((k) => bone("Arm" + k)),
          hands: ["R", "L"].map((k) => bone("Middle2" + k)),
          feet: ["R", "L"].map((k) => bone("Foot" + k)),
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
  assert.equal(data.length, 68);
  if (!process.env.BASELINE)
    for (const r of data) {
      assert.equal(r.lamp, r.t == null);
      assert.equal(r.light > 0, r.lamp);
      assert.ok(r.head[1] < 2.37);
      if (r.i >= 26) assert.ok(r.feet.every((v) => v[1] > 0.09));
    }
} finally {
  await browser.close();
}
