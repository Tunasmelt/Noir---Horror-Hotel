import { BUILD_VERSION } from "./buildVersion.js";
import { useEffect, useRef, useState } from "react";
import { createScene } from "./engine/scene.js";
import { liteMode } from "./engine/quality.js";
import { galleryTest } from "./engine/benchmark.js";

export default function Benchmark({ leave, finish }) {
  const canvas = useRef();
  const [label, setLabel] = useState("Preparing six characters…");
  useEffect(() => {
    let world,
      frame,
      closed = false,
      failed = false;
    const run = galleryTest();
    const quality = liteMode() ? "Lite" : "Full";
    const started = performance.now();
    let preparedMs;
    function fail(error) {
      if (closed) return;
      failed = true;
      console.error(error);
      setLabel("Test interrupted. Check WebGL and reload.");
    }
    function tick(now) {
      if (closed || failed) return;
      try {
        if (!document.hidden) {
          if (run.step(now, world)) {
            finish({
              ...run.report(),
              quality,
              version: BUILD_VERSION,
              preparedMs,
              width: world.width,
              height: world.height,
            });
            return;
          }
          preparedMs ??= Math.round(performance.now() - started);
          setLabel(run.stage + " · " + run.remaining + " s");
        }
        frame = requestAnimationFrame(tick);
      } catch (e) {
        fail(e);
      }
    }
    document.addEventListener("visibilitychange", run.pause);
    try {
      world = createScene(canvas.current, true, fail, undefined, true, true);
      world
        .prepare(run.state, run.player)
        .then((ok) => {
          if (closed || failed) return;
          if (!ok) return fail(new Error("Benchmark load failed"));
          frame = requestAnimationFrame(tick);
        })
        .catch(fail);
    } catch (e) {
      fail(e);
    }
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", run.pause);
      world?.dispose();
    };
  }, [finish]);
  return (
    <main className="game bench">
      <canvas ref={canvas} aria-label="Gallery performance test" />
      <nav>
        <button onClick={leave}>Cancel test</button>
      </nav>
      <div className="benchStatus">
        <small>GALLERY TEST · SIX SCRIPTED ROLES</small>
        <strong>{label}</strong>
      </div>
    </main>
  );
}
