import * as T from "three";
import { hotel } from "../src/engine/hotel.js";
import { start } from "../shared/match.js";
export function measure() {
  const s = start([1, 2]),
    p = s.players[1];
  const camera = new T.PerspectiveCamera(),
    scene = new T.Scene();
  const update = hotel(scene, camera, { shadowMap: {} }, true);
  let writes = 0;
  for (const obj of scene.children) {
    let visible = obj.visible;
    Object.defineProperty(obj, "visible", {
      get() {
        return visible;
      },
      set(v) {
        visible = v;
        writes++;
      },
    });
  }
  const rows = [];
  for (const [x, z] of [
    [0, -3],
    [-40, 3],
    [40, 3],
    [0, 11],
    [0, -3],
  ]) {
    Object.assign(p, { x, z });
    camera.position.set(x, 1.62, z);
    const tick = (t) => update(s, p, t, { on: true, x: 0, y: 0, power: 40 });
    writes = 0;
    tick(0);
    const arrival = writes;
    writes = 0;
    for (let i = 1; i <= 60; i++) tick(i / 60);
    rows.push({
      x,
      z,
      arrival,
      steadyWrites: writes / 60,
      visibleRoots: scene.children.filter((o) => o.visible).length,
    });
  }
  return rows;
}
