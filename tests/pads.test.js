import test from "node:test";
import assert from "node:assert/strict";
import { loadCast, roles } from "./castFixture.js";
import { sculptPads } from "../tools/pads.js";
test("ten reconstructed fingertip pads and knuckles stay within a 1.6 mm edit envelope", async () => {
  for (const role of roles)
    for (const folder of ["hands", "hands-lite"]) {
      const { scene } = await loadCast(role, folder),
        m = scene.getObjectByProperty("isSkinnedMesh", true);
      const p = m.geometry.attributes.position.array.slice(),
        src = p.slice();
      const changed = sculptPads(
        p,
        m.geometry.attributes.normal.array,
        m.skeleton.bones.map((b, i) => [b.name, m.skeleton.boneInverses[i]]),
      );
      assert.equal(changed.size, 10, role);
      for (let i = 0; i < p.length; i += 3)
        assert.ok(
          Math.hypot(...[0, 1, 2].map((j) => p[i + j] - src[i + j])) <= 0.00161,
        );
    }
});
