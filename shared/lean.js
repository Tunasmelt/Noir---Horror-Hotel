import { blocked } from "./world.js";
// Sweep a small camera volume sideways without changing the player's collider.
export function lean(s, p, yaw, amount) {
  const x = Math.cos(yaw),
    z = -Math.sin(yaw);
  const value =
    p &&
    !p.camera &&
    p.hidden == null &&
    !p.caught &&
    !p.out &&
    !p.vault &&
    !p.injured
      ? Math.max(-1, Math.min(1, amount || 0))
      : 0;
  let shift = 0;
  for (let i = 1; i <= 15; i++) {
    const d = value * 0.03 * i;
    if (!value || blocked(s, p.x + x * d, p.z + z * d, 0.114)) break;
    shift = d;
  }
  return { x: shift * x, z: shift * z, roll: -shift * 0.27 };
}
