import { placements } from "./placements.js";
import { dist, visible } from "./world.js";
const item = placements.find((q) => q.model === "bell");
export const bell = { x: item.x, y: item.y + 0.197 * item.scale, z: item.z };
// Aim at the knob, but stop the visibility ray at the desk's front lip.
const lip = { x: bell.x, z: -6.03 };
export function atBell(s, p) {
  const dx = bell.x - p.x,
    dz = bell.z - p.z;
  return (
    p.z > lip.z &&
    dist(p, bell) < 1.58 &&
    -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz >
      Math.cos(0.24) * Math.hypot(dx, dz) &&
    visible(s, p, lip)
  );
}
export function strike(s, p) {
  if (
    s.bell?.remaining > 0 ||
    p.out ||
    p.caught ||
    p.hidden != null ||
    p.vault ||
    p.camera ||
    !atBell(s, p)
  )
    return false;
  s.bell = { remaining: 4, seq: (s.bell?.seq || 0) + 1 };
  return true;
}
export function bellMix(s, ear, yaw) {
  if (!(s.bell?.remaining > 2.5) || ear.out) return;
  const d = dist(ear, bell);
  if (d > 18) return;
  const clear = visible(s, ear, lip);
  const pan =
    ((bell.x - ear.x) * Math.cos(yaw) - (bell.z - ear.z) * Math.sin(yaw)) /
    Math.max(1, d);
  return {
    finish: "bell",
    pan,
    volume: (clear ? 0.55 : 0.21) / (1 + 0.018 * d * d),
    cutoff: clear ? 6700 : 1550,
  };
}
