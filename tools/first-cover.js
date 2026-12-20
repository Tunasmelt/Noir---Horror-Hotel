// First-person hiding, leaving and discovery replay.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/first-cover";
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
    const rows = [];
    const { action } = await import("/shared/match.js");
    const { hiding } = await import("/shared/world.js");
    for (const [spot, mode] of [
      [2, "leave"],
      [3, "leave"],
      [2, "search"],
      [3, "found"],
      [3, "search"],
    ]) {
      if (sample === "search" && mode !== "search") continue;
      const s = start([0, 1, 2]),
        [hunter, guest] = s.players,
        h = hiding[spot],
        bed = spot === 3;
      const setup = {
        x: h.x + (bed ? 0.92 : 0),
        z: h.z + (bed ? 0 : 1.04),
        yaw: bed ? Math.PI / 2 : 0,
        pitch: bed ? -0.74 : -0.34,
        light: true,
      };
      Object.assign(guest, setup);
      const p = mode === "search" ? hunter : guest;
      if (mode === "search") {
        action(s, guest)[1]();
        resolve(s, 1.1);
        Object.assign(hunter, setup, {
          x: bed ? h.x + 0.89 : h.x + 0.19,
          z: bed ? h.z + 0.84 : setup.z,
        });
      }
      if (!(await scene.prepare(s, p))) throw Error("prepare");
      for (let i = -4; i < (mode === "search" ? 25 : 50); i++) {
        if (i === 3) action(s, p)[1]();
        if (i === 26 && mode === "leave") action(s, p)[1]();
        if (i === 24 && mode === "found") {
          Object.assign(hunter, setup, { z: h.z + 0.3 });
          action(s, hunter)[1]();
        }
        move(
          s,
          p,
          { x: 0, z: 0, yaw: p.yaw, pitch: p.pitch, light: true },
          0.05,
        );
        time += 50;
        document.dispatchEvent(new Event("visibilitychange"));
        if (
          sample &&
          i >= 0 &&
          ![
            0, 3, 5, 6, 8, 9, 10, 11, 14, 15, 16, 18, 20, 24, 29, 32, 34, 36,
            38, 40, 43, 49,
          ].includes(i)
        ) {
          resolve(s, 0.05);
          continue;
        }
        scene.render(s, p, p.yaw, p.pitch);
        await new Promise(requestAnimationFrame);
        if (i < 0) continue;
        rows.push({
          spot,
          mode,
          i,
          light: p.light,
          hidden: guest.hidden,
          caught: !!guest.caught,
          eye: worldCamera.position.toArray(),
          yaw: worldCamera.rotation.y,
          pitch: worldCamera.rotation.x,
        });
        await window.frame(
          String(rows.length - 1).padStart(3, "0"),
          canvas.toDataURL(),
        );
        resolve(s, 0.05);
      }
    }
    scene.dispose();
    return rows;
  }, process.env.SAMPLE);
  console.log(JSON.stringify(data));
  assert.deepEqual(errors, []);
  for (const r of data) {
    if (r.mode !== "search" && (r.hidden != null || r.caught))
      assert.ok(!r.light);
    if (r.i === (r.mode === "search" ? 24 : 49)) {
      assert.equal(r.caught, r.mode !== "leave");
      assert.equal(r.light, r.mode !== "found");
    }
  }
} finally {
  await browser.close();
}
