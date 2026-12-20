import { Vector3 as V, MathUtils } from "three";
import { solve, turn } from "./ik.js";
import { ease } from "../../shared/props.js";
const pos = (b) => b.getWorldPosition(new V());
export function vaultSurface(v) {
  if (!Number.isFinite(v?.to) || !Number.isFinite(v?.from)) return;
  if (Math.abs(v.to + 6.5) < 1.01) return reception;
  if (Math.abs(v.to - 5.6) < 1.3) return kitchen;
}
const reception = { z: -6.5, half: 0.52, top: 1.177 },
  kitchen = { z: 5.6, half: 0.737, top: 1.133 };
export function plantZ(v, surface) {
  const near = Math.abs(v.from - surface.z);
  return (
    surface.z +
    Math.sign(v.from - v.to) *
      (0.75 * near - 0.25 * Math.abs(v.to - surface.z) - 0.49)
  );
}
export function handPlant(p, side) {
  const v = p.vault,
    surface = vaultSurface(v),
    z = plantZ(v, surface);
  const sign = Math.sign(v.to - v.from),
    k = side === "R" ? 1 : -1;
  let x = p.x + sign * k * 0.32;
  let y = surface.top + 0.028;
  if (surface === reception) {
    // Rest on the open ledger or steer around the bell's plunger.
    if (Math.abs(x - 0.606) < 0.16 && Math.abs(z + 6.28) < 0.19)
      x = x < 0.606 ? 0.446 : 0.766;
    if (Math.abs(x) < 0.36 && Math.abs(z + 6.36) < 0.21) y += 0.06;
  }
  return new V(x, y, z);
}
export function vaultContact(scene, b, p) {
  const v = p?.vault,
    surface = vaultSurface(v);
  if (!surface) return;
  const { top, z, half } = surface,
    t = v.t,
    sign = Math.sign(v.to - v.from),
    scale = scene.scale.y;
  const rise = ease(0.01, 0.34, t) * (1 - ease(0.66, 0.99, t));
  const fold = ease(0.03, 0.27, t) * (1 - ease(0.47, 0.82, t));
  const grip = ease(0.02, 0.255, t) * (1 - ease(0.4, 0.61, t));
  // Local Y on this rig is scaled for the Silencer. Keep both counters in metres.
  const pelvis = MathUtils.lerp(0.79 * scale, top + 0.46, rise);
  b.Hips.position.y = (pelvis - scene.position.y) / scale;
  b.Spine.rotation.x += 0.72 * fold;
  b.Chest.rotation.x += 0.23 * fold;
  b.Neck.rotation.x -= 0.49 * fold;
  b.Head.rotation.x -= 0.25 * fold;
  const lift = ease(0.025, 0.275, t) * (1 - ease(0.715, 0.985, t));
  for (const side of ["R", "L"]) {
    const k = side === "R" ? 1 : -1,
      lateral = k * sign;
    const ankle = b["Foot" + side];
    const foot = new V(
      p.x + lateral * (0.12 + 0.038 * lift),
      0.115 * scale + (top + 0.225 - 0.115 * scale) * lift,
      p.z + sign * (0.07 * k + 0.19 * (2 * ease(0.29, 0.7, t) - 1) * lift),
    );
    const edge = sign * (p.z - z);
    const wide =
      (1 - ease(0.17, 0.33, t)) * (1 - ease(0.3, 0.85, -edge - half));
    if (t < 0.32)
      foot.z =
        z +
        sign *
          Math.min(
            sign * (foot.z - z),
            -half -
              0.29 * (1 - ease(0.24, 0.32, t)) +
              0.36 * ease(0.24, 0.32, t),
          );
    solve(
      b["Thigh" + side],
      b["Shin" + side],
      ankle,
      foot,
      new V(lateral * (0.54 + 0.65 * wide), 0, sign * (1 - wide)),
      1,
      true,
    );
    if (!grip) continue;
    const wrist = b["Hand" + side],
      pad = b["Middle2" + side];
    const anchor = handPlant(p, side);
    const span = pos(pad).distanceTo(pos(wrist));
    const direction = new V(-lateral * 0.23, 0.45, -sign).normalize();
    direction
      .lerp(
        pos(b["Arm" + side])
          .sub(anchor)
          .normalize(),
        0.25 + 0.45 * ease(0.3, 0.41, t),
      )
      .normalize();
    const goal = anchor.clone().addScaledVector(direction, span);
    solve(
      b["Arm" + side],
      b["Forearm" + side],
      wrist,
      goal,
      new V(lateral, -0.15, -sign * 0.58),
      grip,
    );
    const prior = wrist.quaternion.clone();
    turn(wrist, pos(pad).sub(pos(wrist)), anchor.sub(pos(wrist)));
    wrist.quaternion.slerp(prior, 1 - grip);
  }
}
// Keep the soles at floor height while the impact pose lowers the pelvis.
// Moving landings hand control directly to the existing stride solver.
export function settleFeet(scene, b) {
  const up = scene.getWorldQuaternion(scene.quaternion.clone());
  for (const side of ["R", "L"]) {
    const foot = b["Foot" + side],
      goal = pos(foot);
    goal.y = scene.position.y + 0.112 * scene.scale.y;
    solve(
      b["Thigh" + side],
      b["Shin" + side],
      foot,
      goal,
      new V(side === "R" ? 0.15 : -0.15, 0, 1).applyQuaternion(up),
      1,
      true,
    );
  }
}
