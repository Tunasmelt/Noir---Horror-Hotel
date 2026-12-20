// Kitchen doorway for checking a remote beam, without server or game-rule changes.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/doorway";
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
    let owners, spill;
    const scene = createScene(
      canvas,
      true,
      (e) => {
        throw e;
      },
      (world) => {
        spill = world.children.find(
          (o) => o.name === "Field spill" && o.intensity > 0,
        );
        owners = world.children
          .filter((o) => o.name.startsWith("Field spill") && o.intensity > 0)
          .map((o) => o.userData.owner);
      },
      true,
      true,
    );
    const { stepMix } = await import("/src/engine/sound.js");
    const { mixTargets } = await import("/src/engine/ambience.js");
    const { doorFraction } = await import("/shared/props.js");
    const { visible, blocked } = await import("/shared/world.js");
    const state = start([1, 2]);
    const [hunter, p] = state.players;
    Object.assign(p, { x: 1.65, z: 5, light: false, yaw: -Math.PI / 2 });
    Object.assign(hunter, {
      x: 6.6,
      z: 5,
      light: true,
      yaw: Math.PI / 2,
      pitch: -0.24,
      stride: 0,
    });
    state.dark = 15;
    state.time = 890;
    if (!(await scene.prepare(state, p))) throw Error("Preparation failed");
    const rows = [];
    for (let i = -5; i < 80; i++) {
      const t = Math.max(i, 0);
      state.open[3] = i >= 3;
      state.swings =
        i >= 3 && i < 23
          ? { 3: { remaining: (23 - i) * 0.04, duration: 0.8, from: 0 } }
          : {};
      const z = 5 + Math.max(0, 1 - Math.abs(t - 41) / 18) * 2.05;
      const x = 6.6 - Math.max(0, t - 37) * 0.098;
      const dx = x - hunter.x,
        dz = z - hunter.z;
      hunter.stride += Math.hypot(dx, dz) / 0.76;
      Object.assign(hunter, {
        x,
        z,
        motion: dx || dz ? "Sprint" : "Idle",
        direction: Math.atan2(dx, dz),
        yaw: Math.atan2(x - p.x, z - p.z),
      });
      if (blocked(state, x, z, 0.34)) throw Error("Blocked actor at " + i);
      time += 40;
      state.time = 890 - t * 0.04;
      document.dispatchEvent(new Event("visibilitychange"));
      scene.render(state, p, p.yaw, -0.085);
      await new Promise(requestAnimationFrame);
      if (i < 0) continue;
      const step = stepMix(state, p, { ...hunter, motion: "Sprint" }, p.yaw);
      const mood = mixTargets(state, p);
      await window.frame(String(i).padStart(3, "0"), canvas.toDataURL());
      rows.push({
        i,
        x,
        z,
        open: doorFraction(state, 3),
        direct: visible(state, p, hunter),
        owners,
        lens: spill ? visible(state, p, spill.position) : null,
        step,
        score: mood.score,
        pulse: mood.pulse,
        calls: scene.workload.calls,
        triangles: scene.workload.triangles,
      });
    }
    scene.dispose();
    return rows;
  });
  console.log(JSON.stringify(data));
  assert.equal(data.length, 80);
  assert.deepEqual(errors, []);
  for (const row of data) {
    if (!row.direct) {
      assert.deepEqual(row.owners, []);
      assert.equal(row.score, 0);
    }
    assert.notEqual(row.lens, false);
  }
  assert.deepEqual(data[0].owners, []);
  assert.deepEqual(data[25].owners, [1]);
  assert.deepEqual(data[65].owners, [1]);
  assert.ok(
    data[40].step.cutoff > 550 && data[40].step.cutoff < data[38].step.cutoff,
  );
} finally {
  await browser.close();
}
