// Moving poses for checking a remote beam, without server or game-rule changes.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/crossing";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 640, height: 360 },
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
    let owners;
    const scene = createScene(
      canvas,
      true,
      (e) => {
        throw e;
      },
      (world) => {
        owners = world.children
          .filter((o) => o.name.startsWith("Field spill") && o.intensity > 0)
          .map((o) => o.userData.owner);
      },
      true,
      true,
    );
    const state = start([1, 2, 3, 4]);
    state.time = 890;
    const [hunter, across, p, near] = state.players;
    Object.assign(p, { light: false, z: 8 });
    state.dark = 15;
    if (!(await scene.prepare(state, p))) throw Error("Preparation failed");
    const rows = [];
    const walk = (q, x, z, yaw, pitch, light) => {
      const dx = x - q.x,
        dz = z - q.z;
      if (q.placed) q.stride += Math.hypot(dx, dz) / 0.76;
      else q.stride = 0;
      Object.assign(q, {
        x,
        z,
        yaw,
        pitch,
        light,
        placed: true,
        motion: Math.hypot(dx, dz) > 0.0001 ? "Walk" : "Idle",
        direction: Math.atan2(dx, dz),
      });
    };
    // Fixed blocking marks for each actor. Only the test sets these poses.
    for (let i = -5; i < 90; i++) {
      const t = Math.max(i, 0) / 25;
      const pan = Math.min(1, Math.max(0, (t - 1.68) / 0.56));
      const depth = Math.max(1.55, 6.3 - t * 1.85);
      const left = -1.75 + 0.18 * Math.sin(t * 2),
        right = 1.35 + 0.15 * Math.sin(t * 2);
      const x = 0.18 * Math.sin(3 * t) + Math.max(0, t - 2.65) * 1.45;
      walk(hunter, x, 8 - depth, Math.PI + (t > 2.65 ? 0.7 : 0), 0, false);
      walk(
        across,
        left,
        6.35,
        -Math.atan2(-left, Math.max(0.3, depth - 1.65)) * (1 - pan) + pan * 1.4,
        -0.12,
        i < 82,
      );
      walk(
        near,
        right,
        7.35,
        -1.35 * (1 - pan) + pan * Math.atan2(right, depth - 0.65),
        -0.18,
        i < 74 || i >= 80,
      );
      time += 40;
      state.time = 890 - t;
      document.dispatchEvent(new Event("visibilitychange"));
      scene.render(state, p, 0, -0.08);
      await new Promise(requestAnimationFrame);
      if (i < 0) continue;
      await window.frame(String(i).padStart(3, "0"), canvas.toDataURL());
      rows.push({
        i,
        depth,
        owners,
        calls: scene.workload.calls,
        triangles: scene.workload.triangles,
      });
    }
    scene.dispose();
    return rows;
  });
  console.log(JSON.stringify(data));
  assert.equal(data.length, 90);
  assert.deepEqual(errors, []);
  for (const { i, owners } of data) {
    const right = i < 74 || i >= 80;
    if (process.env.QUALITY === "full") {
      assert.deepEqual([...owners].sort(), [
        ...(i < 82 ? [2] : []),
        ...(right ? [4] : []),
      ]);
    } else {
      assert.equal(owners.length, 1);
      if (i < 44 || !right) assert.equal(owners[0], 2);
      if (i >= 54 && right) assert.equal(owners[0], 4);
    }
  }
} finally {
  await browser.close();
}
