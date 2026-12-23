// Presentation only: simulation owns position, yaw, movement speed and stride.
const clamp = (v, max = 1) => Math.max(-max, Math.min(max, v));
const damp = (v, goal, rate, dt) => goal + (v - goal) * Math.exp(-rate * dt);
export const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function viewContinuity() {
  let last;
  return (p) => {
    const cut = !last || p.id !== last.id || p.role !== last.role ||
      p.appearance !== last.appearance ||
      Math.hypot(p.x - last.x, p.z - last.z) > 1.8;
    last = { id: p.id, role: p.role, appearance: p.appearance, x: p.x, z: p.z };
    return cut;
  };
}

export const motionAllowed = (p) => !!p && !p.camera && !p.caught && !p.out &&
  p.hidden == null && !p.cover && !p.vault && !p.gesture && !p.injured;

export function viewMotion() {
  const reset = viewContinuity();
  let fx = 0, fz = 0, sx = 0, sz = 0, turn = 0, previousYaw, suspended = true;
  return (p, yaw, dt, reduced = false, inspecting = false) => {
    const cut = reset(p);
    const allowed = motionAllowed(p) && !reduced && !inspecting;
    const speed = p.motion === "Sprint" || p.motion === "Walk"
      ? (1 + .48 * (p.boost ?? Number(p.motion === "Sprint"))) / 1.48
      : p.motion === "Sneak" ? .46 / 1.48 : 0;
    const moving = allowed && Number.isFinite(p.direction) ? speed : 0;
    const tx = moving ? moving * Math.sin(p.direction) : 0;
    const tz = moving ? moving * Math.cos(p.direction) : 0;
    const dyaw = angleDelta(yaw, previousYaw ?? yaw);
    previousYaw = yaw;
    if (cut || !allowed || suspended || Math.abs(dyaw) > .75) {
      fx = sx = tx; fz = sz = tz; turn = 0;
      suspended = !allowed;
      return { side: 0, forward: 0, turn: 0, roll: 0 };
    }
    suspended = false;
    const t = Math.max(0, Math.min(.1, dt));
    // Difference of two exact low-pass responses is an impulse. Work in world
    // axes first so reversing travel is detected even if scalar speed is unchanged.
    fx = damp(fx, tx, 30, t);
    fz = damp(fz, tz, 30, t);
    sx = damp(sx, tx, 9, t);
    sz = damp(sz, tz, 9, t);
    const dx = fx - sx, dz = fz - sz;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const side = clamp(c * dx - s * dz);
    const forward = clamp(-s * dx - c * dz);
    turn = damp(turn, t ? clamp(dyaw / (3 * t)) : 0, 14, t);
    // Only a small cosmetic bank; no added yaw, pitch or camera translation.
    return { side, forward, turn, roll: clamp(-.014 * turn - .010 * side, .024) };
  };
}

export function armTransition(left, right, pose, p) {
  if (!motionAllowed(p) || pose.reduced || pose.inspection || pose.vaultHands ||
      pose.assist || pose.search || pose.cover || pose.help?.drop || pose.help?.returning)
    return;
  const { forward = 0, side = 0, turn = 0 } = pose.transition || {};
  const free = .030 * side + .022 * turn;
  left.position.x -= free;
  left.position.z += .048 * forward;
  left.rotation.z += .065 * side + .050 * turn;
  left.rotation.x -= .045 * forward;
  // The lamp hand has less inertia; preserve its mount and all finger poses.
  const room = 1 - clamp(pose.tuck || 0);
  right.position.x -= (.014 * side + .009 * turn) * room;
  right.position.z += .014 * forward * room;
}
