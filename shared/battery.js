import { cells } from "./placements.js";
import { visible, dist } from "./world.js";
export function canHoldLamp(p) {
  return !(
    p.caught ||
    p.out ||
    p.hidden != null || p.cover ||
    p.camera ||
    p.vault ||
    p.gesture?.kind === "assist" ||
    p.motion === "Crawl" ||
    p.motion === "Prone"
  );
}
export const lit = (p) => !!p.light && (p.battery ?? 100) > 0 && canHoldLamp(p);
export const lowCharge = 15;
export function lamp(p, requested, dt) {
  p.battery ??= 100;
  requested = requested && canHoldLamp(p);
  if (requested) p.battery = Math.max(0, p.battery - (dt * 100) / 180);
  p.light = !!requested && p.battery > 0;
}
export function facing(p, item) {
  const x = item.x - p.x,
    z = item.z - p.z;
  return -Math.sin(p.yaw) * x - Math.cos(p.yaw) * z >= 0.58 * Math.hypot(x, z);
}
export function canTake(s, p, c) {
  if (
    !c ||
    s.taken.includes(c.id) ||
    p.battery >= 99 ||
    dist(p, c) > 1.55 ||
    !facing(p, c)
  )
    return false;
  // Test to the approach side of the support, outside its solid footprint.
  const nx = Math.sin(c.yaw),
    nz = Math.cos(c.yaw);
  if ((p.x - c.x) * nx + (p.z - c.z) * nz < 0.15) return false;
  return visible(s, p, { x: c.x + nx * 0.29, z: c.z + nz * 0.29 });
}
export function availableCell(s, p) {
  return cells.find(
    (c) =>
      canTake(s, p, c) &&
      !s.players.some((q) => q.gesture?.cell === c.id && !q.caught && !q.out),
  );
}
