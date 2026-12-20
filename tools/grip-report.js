import { loadCast, roles } from "../tests/castFixture.js";
import { bindHands } from "../src/engine/viewRig.js";
import * as T from "three";
import { lampRadius, mountLamp } from "../src/engine/pressure.js";
const lamp = new T.Group();
mountLamp(lamp);
const inverse = lamp.quaternion.clone().invert();
console.log(
  "All distances in mm. Pad centres use the grip test landmarks. Positive gap is the pad centre's radial distance beyond the cylindrical handle surface, before skin response.",
);
console.log("Role Tier Press Digit CenterX CenterY CenterZ Gap");
for (const role of roles)
  for (const tier of ["hands", "hands-lite"]) {
    const { scene, bones } = await loadCast(role, tier),
      arms = [{ g: new T.Group() }, { g: new T.Group() }],
      pose = bindHands(scene, arms, role, true);
    for (const press of [0, 0.5, 1]) {
      pose(1, 0.48, press);
      scene.updateMatrixWorld(true);
      for (const k of ["Index", "Middle", "Ring", "Little", "Thumb"]) {
        const p = (
          k === "Thumb"
            ? new T.Vector3(0.015, -0.013, 0.002)
            : new T.Vector3(0.009, -0.011, -0.002)
        )
          .applyMatrix4(bones[k + "3L"].matrixWorld)
          .sub(lamp.position)
          .applyQuaternion(inverse);
        console.log(
          role,
          tier,
          press,
          k,
          ...[...p.toArray(), Math.hypot(p.x, p.y) - lampRadius].map((v) =>
            (1000 * v).toFixed(2),
          ),
        );
      }
    }
  }
