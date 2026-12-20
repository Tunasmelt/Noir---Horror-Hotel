// Fixed poses for checking a remote beam, without server or game-rule changes.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.FRAMES || "previews/pursuit";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 768, height: 432 },
    reducedMotion: "reduce",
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
    Object.assign(near, { x: 1.4, z: 7, yaw: -1.57, pitch: -0.28 });
    Object.assign(across, { x: -1.65, z: 5.25, yaw: -0.52, pitch: -0.14 });
    Object.assign(hunter, { z: 1.9, x: 0, light: false, yaw: Math.PI });
    if (!(await scene.prepare(state, p))) throw Error("Preparation failed");
    const rows = [];
    for (const name of [
      "gallery",
      "blackout",
      "switch",
      "restore",
      "off",
      "close",
    ]) {
      state.dark = name === "gallery" ? 0 : 15;
      across.light = name !== "switch" && name !== "off";
      near.light = name !== "off";
      if (name === "close") hunter.z = 4.5;
      for (let j = 0; j < 5; j++) {
        time += 40;
        scene.render(state, p, 0, -0.08);
        await new Promise(requestAnimationFrame);
      }
      await window.frame(name, canvas.toDataURL());
      rows.push({
        name,
        owners,
        calls: scene.workload.calls,
        triangles: scene.workload.triangles,
      });
    }
    scene.dispose();
    return rows;
  });
  console.log(JSON.stringify(data, null, 2));
  assert.equal(data[4].owners.length, 0);
  const both = process.env.QUALITY === "full" ? [4, 2] : [2];
  assert.deepEqual(
    data.map((row) => row.owners),
    [both, both, [4], both, [], both],
  );
} finally {
  await browser.close();
}
