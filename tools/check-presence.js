import assert from "node:assert/strict";
import { loadCast, roles } from "../tests/castFixture.js";
import * as T from "three";
for (const name of roles) {
  const { scene, animations, bones } = await loadCast(
    name,
    "../exports/editable",
  );
  const mixer = new T.AnimationMixer(scene);
  assert.equal(animations.length, 8);
  const hair = scene.getObjectByName("Strands");
  if (name !== "Silencer") {
    assert.equal(hair.parent, bones.Head);
    assert.equal(hair.geometry.index.count, 855 * 18);
  }
  for (const direction of ["Left", "Right"]) {
    const clip = animations.find((c) => c.name === "Pivot" + direction);
    assert.ok(Math.abs(clip.duration - 0.56) < 0.0001);
    const act = mixer.clipAction(clip);
    act.setLoop(T.LoopOnce, 1);
    act.clampWhenFinished = true;
    act.play();
    mixer.update(0.57);
    const heading = new T.Vector3(0, 0, 1).applyQuaternion(
      bones.Hips.quaternion,
    );
    assert.ok(heading.x * (direction === "Left" ? 1 : -1) > 0.999);
    act.stop();
  }
  console.log(
    name,
    animations.length,
    "clips, 90 degree left and right turns",
    hair ? "and 855 head-parented strands" : "and fixed mask",
  );
}
