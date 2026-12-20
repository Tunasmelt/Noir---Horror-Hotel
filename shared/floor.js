import { runners } from "./north.js";
// Surface boundaries match the rug and tile quads and the rooftop walkway.
export function floorAt({ x, z }) {
  if (x < -40 && z < -6) return "metal";
  if (x > 14 && x < 17 && z < -10) return "metal";
  if (z < -10 && Math.abs(x) <= 14.2) {
    if (z < -14 && x >= 8) return "tile";
    return runners.some(
      ([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2,
    )
      ? "carpet"
      : "wood";
  }
  if (x > 25)
    return (Math.abs(x - 40) < 8 && Math.abs(z + 8) < 0.75) ||
      (Math.abs(x - 40) < 1.05 && Math.abs(z) < 3.8)
      ? "metal"
      : "stone";
  if (x < -25 || z > 10) return "stone";
  if (Math.abs(x - 9) < 4.805 && Math.abs(z - 5) < 4.815) return "tile";
  if (Math.abs(x) < 1.34 && Math.abs(z - 1.98) < 7.925) return "carpet";
  if (
    Math.abs(x + 9.77) < 2.775 &&
    (Math.abs(z - 6.42) < 2.155 || Math.abs(z + 3.58) < 2.155)
  )
    return "carpet";
  return "wood";
}
export const footing = {
  carpet: { gain: 0.61, length: 1, bob: 0.82 },
  wood: { gain: 1, length: 1, bob: 1 },
  tile: { gain: 1.1, length: 0.968, bob: 0.95 },
  stone: { gain: 1.04, length: 0.94, bob: 0.91 },
  metal: { gain: 1.21, length: 0.97, bob: 1.04 },
};
export function footSurface(q) {
  if (!Number.isFinite(q.direction)) return floorAt(q);
  const sign = Math.floor(q.stride || 0) % 2 ? 1 : -1;
  return floorAt({
    x: q.x + 0.097 * sign * Math.cos(q.direction),
    z: q.z - 0.097 * sign * Math.sin(q.direction),
  });
}
