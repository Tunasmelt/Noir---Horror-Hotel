import { Raycaster, Vector3 } from "three";
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { checkAssets } from "../plugins/asset-check.js";
import { placements } from "../shared/placements.js";
import { prop } from "../src/engine/props.js";
import { blocked, place } from "../shared/world.js";
import { start } from "../shared/match.js";
test("hotel exports agree with runtime, floor footprints and room identities", () => {
  assert.equal(checkAssets(), 14);
  const s = start([1, 2]);
  assert.equal(new Set(placements.map((p) => p.room)).size, 14);
  for (const p of placements) {
    assert.equal(place(p), p.room, p.id);
    if (p.footprint) assert.ok(blocked(s, p.x, p.z), p.id);
  }
});
test("each prop has valid normals and finite positions on both detail tiers", () => {
  for (const name of new Set(placements.map((p) => p.model))) {
    for (const lite of [false, true]) {
      const g = prop(name, lite).geometry;
      for (const attr of ["position", "color", "normal"])
        assert.ok(g.attributes[attr].array.every(Number.isFinite), name);
      g.computeBoundingBox();
      assert.ok(g.boundingBox.min.y > -0.01, name);
    }
  }
});
test("gallery luggage and both utility cells sit on solid supports at their contact surfaces", () => {
  for (const lite of [true, false]) {
    for (const [room, base, load] of [
      ["Gallery corridor", "case", "case"],
      ["Basement", "crate", "cell"],
      ["Rooftop", "crate", "cell"],
    ]) {
      const items = placements.filter((p) => p.room === room);
      const bottom = items.find((p) => p.model === base && p.y === 0);
      const top = items.find((p) => p.model === load && p.y > 0);
      const bounds = (p) => {
        const g = prop(p.model, lite).geometry;
        g.computeBoundingBox();
        const b = g.boundingBox;
        return {
          min: p.y + b.min.y * p.scale,
          max: p.y + b.max.y * p.scale,
          depth: b.max.z * p.scale,
        };
      };
      const b = bounds(bottom),
        a = bounds(top);
      if (load === "case")
        assert.ok(
          Math.abs(a.min - b.max) < 0.004,
          room + " gap " + (a.min - b.max),
        );
      assert.ok(Math.abs(top.z - bottom.z) + a.depth < b.depth, room);
      const support = prop(base, lite);
      support.position.set(bottom.x, bottom.y, bottom.z);
      support.rotation.y = bottom.yaw;
      support.scale.setScalar(bottom.scale);
      support.updateMatrixWorld();
      for (const side of [-1, 1]) {
        const ray = new Raycaster(
          new Vector3(
            top.x + side * (load === "cell" ? 0.065 : 0.23),
            2,
            top.z,
          ),
          new Vector3(0, -1, 0),
        );
        const hit = ray.intersectObject(support)[0];
        assert.ok(
          hit &&
            Math.abs(hit.point.y - a.min) < (load === "cell" ? 0.001 : 0.014),
          room + " surface " + hit?.point.y,
        );
      }
    }
  }
});

test("the page declares a bundled icon so browsers do not request a missing favicon", () => {
  const icon = readFileSync("index.html", "utf8").match(/<link rel="icon"[^>]*href="([^"]+)"/)?.[1];
  assert.ok(icon && existsSync("public" + icon), String(icon));
});
