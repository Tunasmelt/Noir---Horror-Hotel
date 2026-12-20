import { spend, vaultCost } from "./stamina.js";
import { blocked } from "./world.js";
import { ease } from "./props.js";

// Centre, half depth and safe lateral range. Keep clear of the lamp and phone.
const furniture = [
  [0, -6.5, 0.43, 0.55],
  [9.75, 5.6, 0.7, 1.12],
];
export function reserved(s, p, x, z) {
  return s.players.some(
    (q) =>
      q.id !== p.id &&
      !q.out &&
      q.vault &&
      Math.hypot(q.x - x, q.vault.to - z) < 0.7,
  );
}
export function landing(s, p, lead = 0) {
  if (
    !p ||
    p.vault ||
    p.hidden != null ||
    p.cover ||
    p.gesture?.kind === "assist" ||
    p.low ||
    p.caught ||
    p.camera ||
    p.out ||
    p.injured ||
    p.energy < vaultCost ||
    p.tired
  )
    return;
  for (const [x, z, half, width] of furniture) {
    const side = Math.sign(p.z - z),
      gap = Math.abs(p.z - z) - half;
    if (
      Math.abs(x - p.x) > width ||
      gap < 0.32 ||
      gap > 0.95 + lead ||
      side * Math.cos(p.yaw) < 0.8
    )
      continue;
    const end = z - side * (half + 0.53);
    if (
      !blocked(s, p.x, end) &&
      !reserved(s, p, p.x, end) &&
      !s.players.some(
        (q) =>
          q.id !== p.id &&
          !q.out &&
          (Math.hypot(q.x - p.x, q.z - end) < 0.7 ||
            (q.vault &&
              Math.abs(q.x - p.x) < 0.7 &&
              Math.abs(q.vault.to - p.z) < 0.8)),
      )
    )
      return end;
  }
}
export function vaultReady(s, p) {
  // A running player can queue the input just before reaching the counter.
  const lead = p.boost >= 0.65 ? 1.24 : 0;
  return landing(s, p, lead) != null;
}
export function vault(s, p, k, dt) {
  p.impact = Math.max(0, (p.impact || 0) - dt);
  if (p.queuedVault && (k.z >= 0 || !k.run || p.low || p.injured))
    delete p.queuedVault;
  if (!p.vault && (k.vault || p.queuedVault)) {
    const to = landing(s, p);
    if (to != null) {
      delete p.queuedVault;
      const fast = !!(k.run && k.z < 0 && p.boost >= 0.65);
      p.vault = { from: p.z, to, t: 0, duration: fast ? 0.56 : 0.74, fast };
      spend(p, vaultCost);
      delete p.gesture;
    } else if (k.vault && k.run && k.z < 0 && vaultReady(s, p)) {
      p.queuedVault = 0.28;
    }
    if (p.queuedVault && (p.queuedVault -= dt) <= 0) delete p.queuedVault;
  }
  const v = p.vault;
  if (!v) return false;
  p.low = false;
  p.lean = 0;
  v.t = Math.min(1, v.t + dt / v.duration);
  p.z = v.from + (v.to - v.from) * ease(0.08, 0.92, v.t);
  p.motion = "Crouch";
  if (v.t >= 1 - 1e-9) {
    p.z = v.to;
    p.boost = v.fast && k.run && k.z < 0 && !p.tired ? 0.42 : 0;
    p.heading = {
      x: 0,
      z: Math.sign(v.to - v.from),
      dx: 0,
      dz: Math.sign(v.to - v.from),
    };
    delete p.vault;
    p.impact = 0.2;
    p.landings = (p.landings || 0) + 1;
    p.motion = "Idle";
  }
  return true;
}
export function arc(p) {
  const t = p?.vault?.t;
  return t == null ? 0 : ease(0, 0.38, t) * (1 - ease(0.62, 1, t));
}
export function vaultPose(p, reduced = false) {
  const t = p?.vault?.t ?? 0;
  const brace = ease(0, 0.23, t) * (1 - ease(0.36, 0.67, t));
  const lift = arc(p);
  const land = p?.impact > 0 ? Math.sin((Math.PI * p.impact) / 0.2) : 0;
  return {
    brace,
    lift,
    land,
    rise: (reduced ? 0.35 : 0.71) * lift - (reduced ? 0 : land * 0.092),
  };
}
