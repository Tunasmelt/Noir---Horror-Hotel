// Run against npm run dev. Pixel readback forces GPU completion for each sample.
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 640, height: 400 },
    reducedMotion: "reduce",
  });
  await page.goto(
    (process.env.NOIR_URL || "http://localhost:3000") +
      "/?quality=" +
      (process.env.COST_QUALITY === "full" ? "full" : "lite"),
  );
  const data = await page.evaluate(async () => {
    const { createScene } = await import("/src/engine/scene.js");
    const { start } = await import("/shared/match.js");
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    let calls, triangles, shadows;
    for (const method of [
      "drawElements",
      "drawArrays",
      "drawElementsInstanced",
      "drawArraysInstanced",
    ]) {
      const draw = gl[method].bind(gl);
      gl[method] = (...args) => {
        calls++;
        if (args[0] === gl.TRIANGLES) {
          const count = args[method.includes("Elements") ? 1 : 2];
          const n =
            (count * (method.endsWith("Instanced") ? args.at(-1) : 1)) / 3;
          triangles += n;
          if (gl.getParameter(gl.FRAMEBUFFER_BINDING)) shadows += n;
        }
        return draw(...args);
      };
    }
    // Advance animation by identical steps across revisions and hardware.
    // Time actual GPU completion using the original monotonic clock.
    const realTime = performance.now.bind(performance);
    let stamp = 10000;
    performance.now = () => stamp;
    const view = createScene(
      canvas,
      true,
      (err) => {
        throw err;
      },
      undefined,
      true,
    );
    const state = start([1, 2, 3, 4, 5, 6]);
    state.time = 890;
    const p = state.players[2];
    if (!(await view.prepare(state, p))) throw Error("Load failed");
    const results = [];
    for (const [yaw, lights] of [
      [0, "all"],
      [Math.PI, "all"],
      [0, "all"],
      [0, "local"],
      [0, "off"],
    ]) {
      for (const player of state.players)
        player.light = lights === "all" || (lights === "local" && player === p);
      const times = [];
      for (let i = 0; i < 10; i++) {
        document.dispatchEvent(new Event("visibilitychange")); // lock initial scale
        calls = triangles = shadows = 0;
        stamp += 40;
        const t = realTime();
        view.render(state, p, yaw, 0);
        if (
          view.workload &&
          (view.workload.calls !== calls ||
            view.workload.triangles !== triangles)
        )
          throw Error(
            JSON.stringify({ calls, triangles, info: view.workload }),
          );
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        if (i >= 2) times.push(realTime() - t);
        if (canvas.width !== 640 || gl.isContextLost())
          throw Error("Invalid sample");
        if (i === 9)
          results.push({
            yaw,
            lights,
            calls,
            triangles,
            shadows,
            medianMs: Math.round(
              times
                .sort((a, b) => a - b)
                .slice(3, 5)
                .reduce((a, b) => a + b) / 2,
            ),
            image: canvas.toDataURL(),
          });
        await new Promise(requestAnimationFrame);
      }
    }
    delete performance.now;
    view.dispose();
    return results;
  });
  for (const [i, result] of data.entries()) {
    if (process.env.FRAMES)
      await writeFile(
        process.env.FRAMES + "/view" + i + ".png",
        Buffer.from(result.image.split(",")[1], "base64"),
      );
    delete result.image;
  }
  console.log(JSON.stringify(data, null, 2));
} finally {
  await browser.close();
}
