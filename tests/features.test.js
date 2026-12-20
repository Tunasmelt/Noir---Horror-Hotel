import test from "node:test";
import assert from "node:assert/strict";
import { roles, loadCast } from "./castFixture.js";
import { features } from "../src/engine/features.js";
test("face edits stay on the head, fibre tips follow the head joint and the mask stays rigid", async () => {
  for (const role of roles)
    for (const lite of [true, false]) {
      const { scene, bones } = await loadCast(role, lite ? "lite" : "models");
      const skin = scene.getObjectByName("Skin"),
        a = skin?.geometry.attributes.position.array.slice();
      features(scene, bones, role, lite);
      const tips = scene.getObjectByName("Strands");
      if (role === "Silencer") {
        assert.ok(!tips);
        continue;
      }
      assert.equal(tips.parent, bones.Head);
      assert.equal(tips.geometry.index.count, (lite ? 195 : 855) * 18);
      let changed = 0;
      for (let i = 0; i < a.length; i += 3) {
        const b = skin.geometry.attributes.position.array;
        const gap = Math.hypot(
          a[i] - b[i],
          a[i + 1] - b[i + 1],
          a[i + 2] - b[i + 2],
        );
        if (gap) {
          changed++;
          assert.ok(gap < 0.005 && a[i + 1] > 1.49);
        }
      }
      assert.ok(changed > 120, role);
    }
});
