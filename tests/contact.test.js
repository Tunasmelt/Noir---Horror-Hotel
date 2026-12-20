import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { elbowPoint } from "../src/engine/contact.js";
import { gripFrame } from "../src/engine/grip.js";
import { bindHands } from "../src/engine/viewRig.js";
import { loadCast, roles } from "./castFixture.js";
import { durations } from "../shared/gestures.js";
test("elbow follows the lower pole and preserves link lengths in reach", () => {
  const start = new T.Vector3(-0.2, -0.2, 0),
    pole = new T.Vector3(-0.5, -1, 0);
  for (const z of [-0.23, -0.44, -0.64]) {
    const end = start.clone().add(new T.Vector3(0, 0, z)),
      e = elbowPoint(start, end, pole);
    assert.ok(e.y < start.y && e.x < start.x);
    assert.ok(
      Math.abs(e.distanceTo(start) - 0.34) < 1e-6 &&
        Math.abs(e.distanceTo(end) - 0.32) < 1e-6,
    );
  }
  for (const end of [start, pole, new T.Vector3(0, -0.1, -1)])
    assert.ok(Number.isFinite(elbowPoint(start, end, pole).length()));
});
test("six Full and six Lite rigs keep index and middle pads on the back during carry and rotation", async () => {
  const range = { record: [Infinity, -Infinity], cell: [Infinity, -Infinity] };
  for (const folder of ["hands", "hands-lite"])
    for (const role of roles) {
      const { scene, bones } = await loadCast(role, folder);
      const arms = [{ g: new T.Group() }, { g: new T.Group() }],
        pose = bindHands(scene, arms, role, true);
      for (const key of ["record", "cell"])
        for (const aspect of [16 / 9, 393 / 820])
          for (const mix of [0, 0.5, 1])
            for (const spin of [-0.66, 0, 0.66]) {
              const f = gripFrame(
                {
                  gesture: {
                    [key]: 1,
                    kind: "collect",
                    remaining: durations.collect * 0.29,
                    collected: true,
                  },
                },
                {
                  contact: new T.Vector3(0.01, -0.14, -1.25),
                  inspection: { mix, spin, tip: -0.13 },
                },
                aspect,
                pose.pad,
              );
              arms[0].g.position.copy(f.wrist);
              arms[0].g.quaternion.copy(f.rotation);
              pose(1, f.curl, 0, 0, key, f);
              scene.updateMatrixWorld(true);
              for (const n of ["Index", "Middle"]) {
                const pad = new T.Vector3(-0.009, -0.011, -0.002)
                  .applyMatrix4(bones[n + "3R"].matrixWorld)
                  .sub(f.center)
                  .applyQuaternion(f.turn.clone().invert());
                const gap =
                  (-pad.z - (key === "record" ? 0.025 : 0.056) * f.size) * 1000;
                range[key][0] = Math.min(range[key][0], gap);
                range[key][1] = Math.max(range[key][1], gap);
                assert.ok(gap > 4 && gap < 16, role + " " + key + " " + gap);
                assert.ok(
                  Math.abs(pad.x) < (key === "record" ? 0.225 : 0.095) * f.size,
                  role + " " + key + " " + pad.x,
                );
              }
            }
    }
  console.log("Pad centre clearance in mm", range);
});
test("all six calibrated index pads follow the bell plunger at full extension", async () => {
  for (const role of roles) {
    const { scene, bones } = await loadCast(role, "hands");
    const arms = [{ g: new T.Group() }, { g: new T.Group() }],
      pose = bindHands(scene, arms, role, true);
    for (const u of [0.4, 0.5, 0.54]) {
      const target = new T.Vector3(0.012, -0.018, -1.13);
      const f = gripFrame(
        {
          gesture: {
            bell: true,
            kind: "press",
            remaining: (1 - u) * durations.press,
          },
        },
        { contact: target },
        393 / 820,
        pose.pad,
        pose.index,
      );
      arms[0].g.position.copy(f.wrist);
      arms[0].g.quaternion.copy(f.rotation);
      pose(1, 0, 0, 1);
      scene.updateMatrixWorld(true);
      const p = new T.Vector3(-0.009, -0.011, -0.002).applyMatrix4(
        bones.Index3R.matrixWorld,
      );
      assert.ok(p.distanceTo(f.grip) < 0.001, role);
    }
  }
});
