import { names } from "../src/engine/objectNames.js";
import * as T from "three";
import { prop } from "../src/engine/props.js";
import { placements } from "../shared/placements.js";
export function contactSheet() {
  const page = document.createElement("canvas"),
    w = 350,
    h = 266;
  page.width = 4 * w;
  page.height = h * 4 + 96;
  const g = page.getContext("2d");
  g.fillStyle = "#100f10";
  g.fillRect(0, 0, page.width, page.height);
  function text(s, x, y, font, c = "#e6b975") {
    g.font = font;
    g.fillStyle = c;
    g.fillText(s, x, y);
  }
  text("NOIR   /   The Hollow Hotel", 27, 57, "38px Georgia", "#f9eddb");
  text("OBJECT STUDIES      /      0.9", 1118, 53, "bold 16px sans-serif");
  const r = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  r.setSize(w, 210);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, w / 210, 0.01, 12);
  scene.add(new T.HemisphereLight(0xffe9d4, 0xb3c1dd, 1.45));
  for (const [x, y, z, c, i] of [
    [-2, 4, 3, 0xffe2bc, 3.3],
    [3, 1, 0, 0x9bcdea, 1.7],
    [1, 2, -2, 0xffca75, 3],
  ]) {
    const d = new T.DirectionalLight(c, i);
    d.position.set(x, y, z);
    scene.add(d);
  }
  Object.entries(names).forEach(([name, label], i) => {
    const m = prop(name);
    scene.add(m);
    const bounds = new T.Box3().setFromObject(m);
    const size = bounds.getSize(new T.Vector3());
    m.position.copy(bounds.getCenter(new T.Vector3())).negate();
    const pitch = ["key", "telephone", "cup", "books"].includes(name)
      ? 0.96
      : 0.41;
    camera.position
      .set(0.47, pitch, 1)
      .normalize()
      .multiplyScalar(
        Math.max(size.x * 0.83 + size.z * 0.25, size.y + size.z * 0.32) * 2.36,
      );
    camera.lookAt(0, 0, 0);
    r.render(scene, camera);
    const x = (i % 4) * w,
      y = 96 + Math.floor(i / 4) * h;
    const grad = g.createRadialGradient(
      x + 175,
      y + 110,
      20,
      x + 175,
      y + 110,
      227,
    );
    grad.addColorStop(0, "#383033");
    grad.addColorStop(1, "#171618");
    g.fillStyle = grad;
    g.fillRect(x + 5, y, w - 10, h - 9);
    g.drawImage(r.domElement, x, y + 4);
    text(
      String(i + 1).padStart(2, "0"),
      x + 20,
      y + 237,
      "bold 14px monospace",
    );
    text(label, x + 57, y + 238, "21px Georgia", "#f7ead7");
    scene.remove(m);
    m.geometry.dispose();
    m.material.dispose();
  });
  text(
    "14 models    /    31 placements    /    9 areas",
    744,
    1015,
    "26px Georgia",
    "#f7ead7",
  );
  text(
    "Rendered from game geometry     •     Full detail",
    745,
    1057,
    "18px sans-serif",
  );
  r.dispose();
  return page.toDataURL("image/jpeg", 0.95).split(",")[1];
}
