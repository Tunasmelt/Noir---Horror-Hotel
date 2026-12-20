import test from "node:test";
import assert from "node:assert/strict";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import * as T from "three";
test("fitted coats breathe and fold at the elbow, facial tension relaxes and mask stays rigid", async () => {
  for (const role of roles)
    for (const tier of ["models", "lite"]) {
      const cast = await loadCast(role, tier),
        { play, scene } = animateCast(role, cast, tier === "lite");
      const garment = scene.children.find(
        (m) => m.morphTargetDictionary?.Inhale != null,
      );
      assert.ok(garment, role);
      for (const name of ["Inhale", "ElbowFold"]) {
        const geom =
          garment.geometry.morphAttributes.position[
            garment.morphTargetDictionary[name]
          ];
        assert.ok(
          geom.array.some((x) => Math.abs(x) > 0.001) &&
            geom.array.every((x) => Math.abs(x) < 0.011),
        );
      }
      assert.equal(!!garment.material.bumpMap, tier === "models");
      for (let i = 0; i < 22; i++)
        play("Sprint", 0.04, { injured: 1 }, new T.Vector3(0, 1.68, 1.1));
      assert.ok(
        garment.morphTargetInfluences[2] > 0 &&
          garment.morphTargetInfluences[3] > 0.1,
      );
      if (role !== "Silencer") {
        const skin = scene.getObjectByName("Skin");
        assert.ok(
          skin.morphTargetInfluences[skin.morphTargetDictionary.Tension] > 0.25,
        );
        assert.ok(cast.bones.EyeL.rotation.y > cast.bones.EyeR.rotation.y);
      } else
        assert.ok(!scene.getObjectByName("Porcelain").morphTargetInfluences);
      play("Idle", 0.05, undefined, undefined, true);
      assert.ok(garment.morphTargetInfluences.every((w) => w === 0));
    }
});
