import test from "node:test";
import assert from "node:assert/strict";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { cropBody, bodyVisible, positionBody } from "../src/engine/body.js";
import * as T from "three";
test("the local rig keeps both shoes and the torso without face or wrist duplicates", async () => {
  for (const name of roles)
    for (const tier of ["models", "lite"]) {
      const rig = await loadCast(name, tier),
        a = animateCast(name, rig, tier === "lite");
      cropBody(a.scene);
      const visible = a.scene.children.filter((o) => o.isMesh && o.visible);
      assert.ok(visible.some((o) => o.name === "Footwear"));
      assert.ok(visible.length >= 2, name);
      for (const o of visible) {
        const {
          index,
          attributes: { position },
        } = o.geometry;
        assert.ok(index.count > 0);
        for (const i of index.array) assert.ok(position.getY(i) < 1.39);
      }
      const p = { x: 2, z: 3, stride: 0, motion: "Idle" };
      positionBody(a, p, 0, 0.05, true);
      a.scene.updateMatrixWorld();
      for (const foot of ["FootL", "FootR"]) {
        const v = rig.bones[foot].getWorldPosition(new T.Vector3());
        assert.ok(v.y < 0.18 && v.y > 0.05 && Math.abs(v.z - p.z) < 0.32);
      }
    }
});
test("the local body stays out of CCTV, cover, low crawl and inactive views", () => {
  assert.ok(bodyVisible({}, -1.4, 0));
  assert.ok(!bodyVisible({}, 0, 0));
  assert.ok(!bodyVisible({}, -1.4, 0.2));
  for (const p of [
    { hidden: 0 },
    { camera: true },
    { out: true },
    { caught: true },
    { low: true, injured: 2 },
  ])
    assert.ok(!bodyVisible(p, -1.5, 0));
});
test("the top of a sprinting coat stays behind the eye rather than cutting into the centre", async () => {
  for (const name of roles) {
    const rig = await loadCast(name),
      a = animateCast(name, rig);
    cropBody(a.scene);
    const v = new T.Vector3();
    for (let frame = 0; frame < 16; frame++) {
      positionBody(
        a,
        {
          x: 0,
          z: 0,
          direction: Math.PI,
          stride: frame / 8,
          motion: "Sprint",
          boost: 1,
        },
        0,
        0.025,
        false,
      );
      a.scene.updateMatrixWorld(true);
      for (const m of a.scene.children.filter((m) => m.isMesh && m.visible)) {
        for (const j of new Set(m.geometry.index.array)) {
          if (m.geometry.attributes.position.getY(j) < 1.32) continue;
          m.getVertexPosition(j, v);
          m.localToWorld(v);
          assert.ok(v.z > 0.07, name + " " + v.z);
        }
      }
    }
  }
});
