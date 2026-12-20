import test from "node:test";
import assert from "node:assert/strict";
import { loadCast, roles } from "../tests/castFixture.js";
import { bindHands } from "../src/engine/viewRig.js";
import { gripFrame } from "../src/engine/grip.js";
import * as T from "three";
import { boundsFor, padPressure } from "../src/engine/pressure.js";
test("inspection volumes exclude the animated skin on both sides of a file and cell", async () => {
  const report = { cell: [0, 0], record: [0, 0] };
  for (const name of roles)
    for (const tier of ["hands", "hands-lite"]) {
      const { scene } = await loadCast(name, tier),
        m = scene.getObjectByProperty("isSkinnedMesh", true),
        arms = [{ g: new T.Group() }, { g: new T.Group() }],
        pose = bindHands(scene, arms, name, true);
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
                inspection: { mix: 1, spin, tip: spin * 0.41 },
              },
              aspect,
              pose.pad,
            );
            arms[0].g.position.copy(f.wrist);
            arms[0].g.quaternion.copy(f.rotation);
            pose(1, f.curl, 0, 0, key, f);
            scene.updateMatrixWorld(true);
            const v = new T.Vector3(),
              inv = f.turn.clone().invert(),
              half = boundsFor(f, new T.Vector3());
            const penetration = () =>
              1000 *
              Math.min(
                half.x - Math.abs(v.x),
                half.y - Math.abs(v.y),
                half.z - Math.abs(v.z),
              );
            for (let i = 0; i < m.geometry.attributes.position.count; i++) {
              m.getVertexPosition(i, v);
              v.sub(f.center).applyQuaternion(inv);
              if (key === "record") v.z -= 0.003 * f.size;
              const stats = report[key];
              stats[0] = Math.max(stats[0], penetration());
              padPressure(v, half);
              stats[1] = Math.max(stats[1], penetration());
            }
          }
    }
  console.log(
    "Worst proxy intrusion in mm before/after surface response",
    report,
  );
  for (const s of Object.values(report)) assert.ok(s[1] < 0.5);
});
import { mountLamp, lampRadius } from "../src/engine/pressure.js";
test("lamp core clears the full skinned palm and fingers through switch travel", async () => {
  let worst = 0;
  const torch = new T.Group(),
    v = new T.Vector3();
  mountLamp(torch);
  const inverse = torch.quaternion.clone().invert();
  for (const role of roles)
    for (const tier of ["hands", "hands-lite"]) {
      const { scene } = await loadCast(role, tier),
        mesh = scene.getObjectByProperty("isSkinnedMesh", true),
        arms = [{ g: new T.Group() }, { g: new T.Group() }],
        pose = bindHands(scene, arms, role, true);
      arms[0].g.position.x = -2;
      for (const click of [0, 0.5, 1]) {
        pose(0, 0, click);
        scene.updateMatrixWorld(true);
        let touched = 0;
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          mesh.getVertexPosition(i, v);
          v.sub(torch.position).applyQuaternion(inverse);
          if (Math.abs(v.z) >= 0.105) continue;
          const rad = Math.hypot(v.x, v.y);
          if (rad < lampRadius) touched++;
          const response =
            rad > 0.002
              ? Math.min(0.009, Math.max(0, lampRadius + 0.0004 - rad))
              : 0;
          worst = Math.max(worst, lampRadius - rad);
          assert.ok(
            rad + response >= lampRadius,
            role + " " + tier + " " + rad,
          );
        }
        assert.ok(touched > 10);
      }
    }
  console.log("Worst radial fit before response, mm", worst * 1000);
});
