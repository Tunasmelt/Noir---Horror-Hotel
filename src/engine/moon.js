import * as T from "three";
import { place } from "../../shared/world.js";

// A single cool light is shared by the three windows. Its mask is independent
// of mains power. It fades out before the camera crosses a room boundary.
export function windowLight(eye, sky) {
  const room = place(eye);
  const guest = room === "Room 101" || room === "Room 102";
  if (!guest && room !== "Kitchen") return null;
  const sign = guest ? -1 : 1;
  const z = guest ? (room === "Room 101" ? -6.34 : 3.66) : 3;
  const fade =
    T.MathUtils.smoothstep(Math.abs(eye.x), 4, 6) *
    T.MathUtils.smoothstep(Math.abs(eye.z), 0, 1.7);
  return {
    x: sign * 15.75,
    z: z - 1.32,
    targetX: sign * 9.22,
    targetZ: z + 2.13,
    strength: fade * (79 + 64 * sky),
  };
}
function stencil() {
  const n = 256,
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + 0.5) / n,
      y = (Math.floor(i / n) + 0.5) / n;
    const u = Math.abs(x - 0.5),
      v = Math.abs(y - 0.5);
    const edge = Math.min(
      0.387 - u,
      0.319 - v,
      Math.abs(u - 0.193) - 0.009,
      u - 0.01,
      v - 0.011,
    );
    const clear = T.MathUtils.smoothstep(edge, -0.015, 0.018);
    const value = 255 * (0.015 + clear * 0.985);
    data.set([value, value, value, 255], i * 4);
  }
  const map = new T.DataTexture(data, n, n);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
export function moon(scene) {
  const source = new T.SpotLight(0x96c9ff, 0, 10.2, 0.525, 0.28, 1.7);
  source.name = "Moon through glass";
  source.map = stencil();
  scene.add(source, source.target);
  return (eye, sky) => {
    const w = windowLight(eye, sky);
    source.intensity = w?.strength || 0;
    if (!w) return;
    source.position.set(w.x, 3.61, w.z);
    source.target.position.set(w.targetX, 0.16, w.targetZ);
  };
}
