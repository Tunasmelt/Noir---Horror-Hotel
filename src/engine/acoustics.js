import { blocked, dist, visible } from "../../shared/world.js";

// Approximate the width of a walking body with parallel sound paths.
// The outer paths may soften a corner, but never grant visual contact.
export function aperture(s, ear, source) {
  const d = dist(ear, source);
  const direct = visible(s, ear, source);
  if (d < 0.01) return { direct, open: Number(direct) };
  const rightX = (source.z - ear.z) / d,
    rightZ = (ear.x - source.x) / d;
  let weight = direct ? 4 : 0;
  for (const offset of [-0.28, -0.13, 0.13, 0.28]) {
    const dx = offset * rightX,
      dz = offset * rightZ;
    const a = { x: ear.x + dx, z: ear.z + dz },
      b = { x: source.x + dx, z: source.z + dz };
    if (
      !blocked(s, a.x, a.z, 0) &&
      !blocked(s, b.x, b.z, 0) &&
      visible(s, a, b)
    )
      weight += Math.abs(offset) < 0.2 ? 3 : 2;
  }
  return { direct, open: weight / 14 };
}
