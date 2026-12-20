import { Vector3 } from "three";
import { animateCast } from "../src/engine/actors.js";
import { strideLength } from "../shared/gait.js";
import { roles, loadCast } from "../tests/castFixture.js";
// Compare horizontal motion between adjacent grounded samples at the same
// clip phase. The in-place control has no stride input, so it bypasses IK.
console.log(
  "Role | clip | grounded intervals | raw travel mm | corrected travel mm | change",
);
for (const name of roles) {
  const cast = await loadCast(name),
    control = await loadCast(name);
  const actor = animateCast(name, cast),
    raw = animateCast(name, control);
  for (const mode of ["Walk", "Sprint", "Sneak"]) {
    const clip = cast.animations.find((c) => c.name === mode);
    let last = {},
      before = 0,
      after = 0,
      n = 0;
    const sample = (a, side) =>
      a.bones["Foot" + side].getWorldPosition(new Vector3());
    const frames = 120;
    // Use the clip's duration as the control clock. Reset both by changing modes between tests.
    for (let j = 0; j < frames * 4; j++) {
      const step = clip.duration / frames;
      const stride = (2 * (j + 1)) / frames;
      const z = stride * strideLength[mode];
      raw.scene.position.z = actor.scene.position.z = z;
      raw.play(mode, step);
      actor.play(mode, step, { stride });
      if (j < frames * 3) continue;
      for (const side of ["L", "R"]) {
        const a = sample(control, side),
          b = sample(cast, side);
        if (a.y / control.scene.scale.y > 0.117) {
          delete last[side];
          continue;
        }
        const prev = last[side];
        if (prev) {
          before += Math.hypot(prev.a.x - a.x, prev.a.z - a.z);
          after += Math.hypot(prev.b.x - b.x, prev.b.z - b.z);
          n++;
        }
        last[side] = { a, b };
      }
    }
    console.log(
      name,
      mode,
      n,
      Math.round(1000 * before),
      Math.round(1000 * after),
      Math.round(100 * (after / before - 1)) + "%",
    );
  }
}
