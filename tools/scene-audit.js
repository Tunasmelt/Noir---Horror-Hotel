import { pantry } from "../shared/fixtures.js";
import { bell } from "../shared/bell.js";
import * as T from "three";
import { hotel } from "../src/engine/hotel.js";
import { disposeScene } from "../src/engine/dispose.js";
import { start } from "../shared/match.js";
import {
  walls,
  solid,
  doors,
  lifts,
  items,
  terminal,
  hiding,
  drawers,
  monitor,
  breaker,
  exits,
  passages,
  phone,
  place,
} from "../shared/world.js";
export function audit() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(75, 16 / 9, 0.05, 55);
  const r = new T.WebGLRenderer(),
    update = hotel(scene, camera, r, false);
  const state = start([0, 1]),
    p = state.players[1];
  const matrix = new T.Matrix4(),
    rows = [],
    groups = {};
  const round = (a) => a.map((n) => Number(n.toFixed(4)));
  // Sample the three layer positions to exclude culled meshes from each floor.
  const seen = new Set();
  for (const [layer, x, z] of [
    ["main", 0, 8],
    ["basement", -40, 3],
    ["roof", 40, 3],
  ]) {
    Object.assign(p, { x, z });
    camera.position.set(x, 1.62, z);
    update(state, p, 0, { on: false, x: 0, y: 0 });
    scene.updateMatrixWorld(true);
    scene.traverseVisible((o) => {
      if (!o.isMesh || seen.has(o.uuid)) return;
      seen.add(o.uuid);
      const g = o.geometry;
      g.computeBoundingBox();
      const tri = (g.index?.count || g.attributes.position.count) / 3;
      for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
        if (o.isInstancedMesh) {
          o.getMatrixAt(i, matrix);
          matrix.premultiply(o.matrixWorld);
        } else matrix.copy(o.matrixWorld);
        const box = g.boundingBox.clone().applyMatrix4(matrix);
        const center = box.getCenter(new T.Vector3());
        const room =
          layer === "roof"
            ? "Rooftop"
            : layer === "basement"
              ? place(center)
              : place(center);
        groups[room] = (groups[room] || 0) + 1;
        rows.push([
          room,
          o.name || o.parent.name || g.type,
          tri,
          ...round(center.toArray()),
          ...round(box.getSize(new T.Vector3()).toArray()),
        ]);
      }
    });
  }
  const result = {
    description:
      "Full scene, powered, fresh match. Room by centre. Includes distant scenery and each instance. Bounds are world-aligned. Excludes actors, particles, sprites, view models and HUD.",
    units: "metres",
    counts: groups,
    interactionAndCollision: {
      walls,
      solid,
      doors,
      lifts,
      items,
      terminal,
      hiding,
      drawers,
      monitor,
      breaker,
      exits,
      passages,
      phone,
      bell,
      pantry,
    },
    columns: [
      "room",
      "nameOrPrimitive",
      "triangles",
      "x",
      "y",
      "z",
      "width",
      "height",
      "depth",
    ],
    instances: rows,
  };
  disposeScene(scene);
  r.dispose();
  return result;
}
