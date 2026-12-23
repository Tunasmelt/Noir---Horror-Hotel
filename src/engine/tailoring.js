import * as T from "three";
import { grain } from "./surfaces.js";
// Position deltas in bind space, in metres. Work from the fitted rib cage
// and elbows so a short sleeve does not inherit a full coat's creases.
export function tailor(mesh, lite) {
  const g = mesh.geometry,
    p = g.attributes.position,
    n = g.attributes.normal;
  const joint = (name) =>
    mesh.skeleton.getBoneByName(name).getWorldPosition(new T.Vector3());
  const chest = joint("Chest"),
    elbow = joint("ForearmR");
  const inhale = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  const fold = inhale.clone();
  const soft = (v) => Math.exp(-v * v);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const ribs =
      soft((y - chest.y) / 0.133) *
      soft(x / 0.174) *
      T.MathUtils.smoothstep(z, -0.04, 0.09);
    inhale.setXYZ(i, 0.002 * Math.sign(x) * ribs, 0.003 * ribs, 0.008 * ribs);
    const side = Math.abs(x);
    const elbowZone = elbow.y + (mesh.name === "Uniform" ? 0.055 : 0);
    const bend = soft((y - elbowZone) / 0.089) * soft((side - elbow.x) / 0.063);
    const wave =
      0.0046 * bend * Math.sin(128 * (y - elbow.y) + 13 * z + 16 * side);
    fold.setXYZ(i, n.getX(i) * wave, 0.17 * wave, n.getZ(i) * wave);
  }
  inhale.name = "Inhale";
  fold.name = "ElbowFold";
  g.morphAttributes.position.push(inhale, fold);
  if (!lite && g.attributes.uv) {
    const fabric = grain();
    fabric.repeat.set(7, 9);
    mesh.material.bumpMap = fabric;
    mesh.material.bumpScale = 0.00024;
    mesh.material.roughness = 0.84;
  }
}
export function respiration(bones) {
  let phase = 0,
    exertion = 0;
  return (mode, player, dt, reduced, reach, effort) => {
    const pace =
      mode === "Sprint"
        ? 1
        : player?.injured
          ? 0.55
          : mode === "Walk"
            ? 0.23
            : 0;
    exertion = T.MathUtils.damp(exertion, pace, 4, dt);
    if (reduced) return 0;
    phase += (1.52 + 3.3 * exertion) * dt;
    const regular = (0.44 + 0.56 * exertion) * (0.5 - 0.5 * Math.cos(phase));
    const fatigue = effort?.fatigue || 0;
    // Use the same breath cycle as the local arms and crossfade back to
    // ordinary clip breathing. Bound weights to the original morph range.
    const winded = T.MathUtils.clamp(0.5 + 0.44 * (effort?.breath || 0), 0, 1);
    const lift = T.MathUtils.lerp(regular, winded, fatigue);
    bones.Ribs.rotation.x -= 0.017 * lift;
    bones.Neck.rotation.x += 0.011 * lift;
    for (const side of ["L", "R"]) {
      const sign = side === "R" ? 1 : -1;
      bones["Clavicle" + side].rotation.z +=
        sign * (0.027 * lift + 0.105 * (side === "R" ? reach : 0));
    }
    return lift;
  };
}
