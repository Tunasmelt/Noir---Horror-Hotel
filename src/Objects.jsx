import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { disposeScene } from "./engine/dispose.js";
import { prop } from "./engine/props.js";
import { names } from "./engine/objectNames.js";
import { liteMode } from "./engine/quality.js";
import { placements } from "../shared/placements.js";
const ids = Object.keys(names);
function studio(node) {
  const renderer = new T.WebGLRenderer({
    canvas: node,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.01, 30);
  scene.add(new T.HemisphereLight(0xffecd8, 0xb6c6f4, 1.55));
  for (const [x, y, z, color, power] of [
    [-2, 3, 2, 0xffe7cb, 3.4],
    [2, 1, 0, 0x9dcbea, 1.9],
    [1, 2, -3, 0xffbd6e, 3.8],
  ]) {
    const key = new T.DirectionalLight(color, power);
    key.position.set(x, y, z);
    scene.add(key);
  }
  const pivot = new T.Group();
  scene.add(pivot);
  let drag,
    radius = 1,
    zoom = 1;
  function render() {
    const { clientWidth: w, clientHeight: h } = node;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.position.z = (radius * 4.1) / Math.min(1, camera.aspect) / zoom;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const observer = new ResizeObserver(() => {
    renderer.setSize(node.clientWidth, node.clientHeight, false);
    render();
  });
  observer.observe(node);
  node.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY];
    node.setPointerCapture(e.pointerId);
  };
  node.onpointermove = (e) => {
    if (!drag || !node.hasPointerCapture(e.pointerId)) return;
    pivot.rotation.y += (e.clientX - drag[0]) * 0.012;
    pivot.rotation.x = T.MathUtils.clamp(
      pivot.rotation.x + (e.clientY - drag[1]) * 0.01,
      -1.5,
      1.5,
    );
    drag = [e.clientX, e.clientY];
    render();
  };
  node.onlostpointercapture = () => {
    drag = null;
  };
  return {
    select(name) {
      disposeScene(pivot);
      const model = prop(name, liteMode());
      pivot.add(model);
      model.geometry.computeBoundingSphere();
      const bound = model.geometry.boundingSphere;
      radius = bound.radius;
      model.position.copy(bound.center).negate();
      pivot.rotation.set(
        ["telephone", "key", "books", "cup"].includes(name) ? 0.82 : 0.29,
        -0.46,
        0,
      );
      zoom = 1;
      render();
    },
    magnify(scale) {
      zoom = T.MathUtils.clamp(zoom * scale, 0.75, 1.68);
      render();
    },
    dispose() {
      observer.disconnect();
      node.onpointerdown =
        node.onpointermove =
        node.onlostpointercapture =
          null;
      disposeScene(scene);
      renderer.dispose();
    },
  };
}
export default function Objects({ leave }) {
  const [i, select] = useState(0),
    [error, fail] = useState(false);
  const node = useRef(),
    view = useRef();
  useEffect(() => {
    try {
      view.current = studio(node.current);
    } catch {
      fail(true);
    }
    return () => view.current?.dispose();
  }, []);
  const id = ids[i],
    list = placements.filter((q) => q.model === id);
  useEffect(() => {
    view.current?.select(id);
  }, [id]);
  const step = (d) => select((n) => (n + ids.length + d) % ids.length);
  return (
    <main
      className="objects"
      onKeyDown={(e) => {
        if (e.key === "Escape") leave();
        if (
          e.target.tagName !== "SELECT" &&
          ["ArrowLeft", "ArrowRight"].includes(e.key)
        )
          step(e.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div className="objectHead">
        <small>Hollow Hotel　/　Objects</small>
        <button onClick={leave}>Back to lobby</button>
      </div>
      <div className="objectStage">
        <canvas ref={node} tabIndex={0} aria-label={"Rotate " + names[id]} />
        <div className="magnify">
          <button
            aria-label="Zoom out"
            onClick={() => view.current?.magnify(0.82)}
          >
            −
          </button>
          <button
            aria-label="Zoom in"
            onClick={() => view.current?.magnify(1.22)}
          >
            +
          </button>
        </div>
      </div>
      {error && (
        <p role="alert">WebGL 2 is required to inspect the hotel objects.</p>
      )}
      <div className="objectInfo" aria-live="polite">
        <small>
          {String(i + 1).padStart(2, "0")}　/　{ids.length}　·　
          {id === "cell"
            ? "Pickup"
            : id === "bell"
              ? "Ring at reception"
              : id === "telephone"
                ? "Recorded message"
                : "Scenery"}
        </small>
        <h2>{names[id]}</h2>
        <p>{[...new Set(list.map((q) => q.room))].join("　·　")}</p>
        <div>
          <button aria-label="Previous object" onClick={() => step(-1)}>
            ←
          </button>
          <select
            aria-label="Hotel object"
            value={i}
            onChange={(e) => select(+e.target.value)}
          >
            {ids.map((name, j) => (
              <option value={j} key={name}>
                {names[name]}
              </option>
            ))}
          </select>
          <button aria-label="Next object" onClick={() => step(1)}>
            →
          </button>
        </div>
        <p className="inspectHint">Drag to rotate　·　Use − and + to zoom</p>
      </div>
    </main>
  );
}
