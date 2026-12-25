// Compare identical frames with and without optional wall screening.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(process.env.NOIR_URL || "http://localhost:3000");
  const results = await page.evaluate(
    async ({ width, lite }) => {
      const { hotel } = await import("/src/engine/hotel.js");
      const { views } = await import("/src/views.js");
      const { start } = await import("/shared/match.js");
      const T = await import("/node_modules/three/build/three.module.js");
      const scene = new T.Scene(),
        camera = new T.PerspectiveCamera(75, 1.6, 0.05, 55);
      const renderer = new T.WebGLRenderer();
      const height = (width * 5) / 8;
      renderer.setSize(width, height);
      const gl = renderer.getContext();
      const s = start([0, 1]),
        p = s.players[1];
      s.time = 890;
      const lights = new WeakSet();
      const update = hotel(scene, camera, renderer, lite, lights);
      scene.traverse(m => {
        if (m.castShadow && m.shadow) lights.add(m.shadow.getFrustum());
      });
      const custom = [];
      scene.traverse((m) => {
        if (m.isMesh && Object.hasOwn(m, "intersectsFrustum"))
          custom.push([m, m.intersectsFrustum]);
      });
      if (!custom.length) throw Error("No screened meshes");
      const a = new Uint8Array(width * height * 4),
        b = new Uint8Array(a.length);
      function draw(buf) {
        renderer.render(scene, camera);
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        if (gl.isContextLost() || !buf.some((x) => x))
          throw Error("Lost frame");
      }
      const rows = [];
      for (const [name, x, z, yaw, pitch] of views) {
        if (Math.abs(x) > 25) continue;
        p.x = x;
        p.z = z;
        p.yaw = yaw;
        p.pitch = pitch;
        camera.position.set(x, 1.65, z);
        camera.rotation.set(pitch, yaw, 0, "YXZ");
        update(s, p, 1, { on: true, power: 35, x: 0, y: 0 });
        draw(a);
        for (const [m] of custom) delete m.intersectsFrustum;
        draw(b);
        for (const [m, test] of custom) m.intersectsFrustum = test;
        let changed = 0,
          maxDelta = 0;
        for (let i = 0; i < a.length; i += 4)
          if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) {
            changed++;
            for (let j = i; j < i + 3; j++)
              maxDelta = Math.max(maxDelta, Math.abs(a[j] - b[j]));
          }
        rows.push({ name, changed, maxDelta });
        await new Promise(requestAnimationFrame);
      }
      return rows;
    },
    {
      width: process.env.WALL_WIDTH === "320" ? 320 : 640,
      lite: process.env.WALL_QUALITY !== "full",
    },
  );
  console.log(JSON.stringify(results, null, 2));
  assert.ok(results.length === 48 && results.every((row) => !row.changed));
} finally {
  await browser.close();
}
