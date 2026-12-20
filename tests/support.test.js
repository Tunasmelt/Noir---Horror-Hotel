import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadCast, roles } from "./castFixture.js";
import { gripFrame } from "../src/engine/grip.js";
import { bindHands } from "../src/engine/viewRig.js";
test("opposite thumbs support both props on every rig, then restore the torch pose", async () => {
  for (const role of roles)
    for (const folder of ["hands", "hands-lite"]) {
      const { scene, bones } = await loadCast(role, folder);
      const arms = [{ g: new T.Group() }, { g: new T.Group() }],
        pose = bindHands(scene, arms, role, true);
      pose(0, 0, 0);
      scene.updateMatrixWorld(true);
      const home = bones.Thumb3L.matrixWorld.clone();
      for (const key of ["cell", "record"])
        for (const aspect of [16 / 9, 393 / 820])
          for (const spin of [-0.66, 0, 0.66]) {
            const f = gripFrame(
              {
                gesture: {
                  kind: "collect",
                  remaining: 0.2378,
                  [key]: 1,
                  collected: true,
                },
              },
              {
                contact: new T.Vector3(0, 0, -1),
                inspection: { mix: 1, spin, tip: 0.29 },
              },
              aspect,
              pose.pad,
            );
            arms[0].g.position.copy(f.wrist);
            arms[0].g.quaternion.copy(f.rotation);
            pose(1, f.curl, 0, 0, key, f);
            scene.updateMatrixWorld(true);
            const local = (side, x) =>
              new T.Vector3(x, -0.013, 0.002)
                .applyMatrix4(bones["Thumb3" + side].matrixWorld)
                .sub(f.center)
                .applyQuaternion(f.turn.clone().invert());
            const a = local("R", -0.015),
              b = local("L", 0.015);
            assert.ok(
              a.x < 0 &&
                b.x > 0 &&
                Math.hypot(a.x + b.x, a.y - b.y, a.z - b.z) < 0.001,
              role + " " + key + " " + a.toArray() + " " + b.toArray(),
            );
          }
      pose(0, 0, 0);
      scene.updateMatrixWorld(true);
      assert.ok(home.equals(bones.Thumb3L.matrixWorld));
    }
});
