import { blocked } from "./world.js";

export const leanAllowed = (p) =>
  !!p && !p.camera && p.hidden == null && !p.cover && !p.caught &&
  !p.out && !p.vault && !p.injured && p.gesture?.partner == null;

// Sweep the camera sideways without moving the authoritative collider.
export function lean(s, p, yaw, amount) {
  const x = Math.cos(yaw), z = -Math.sin(yaw);
  const value = leanAllowed(p) && Number.isFinite(amount)
    ? Math.max(-1, Math.min(1, amount)) : 0;
  let shift = 0;
  for (let i = 1; value && i <= 15; i++) {
    const d = value * 0.45 * i / 15;
    const clear = (d) => !blocked(s, p.x + x * d, p.z + z * d, 0.114);
    if (!clear(d)) {
      // Resolve the last safe centimetres rather than snapping at sweep steps.
      let a = shift, b = d;
      for (let j = 0; j < 6; j++) {
        const m = (a + b) / 2;
        if (clear(m)) a = m;
        else b = m;
      }
      shift = a;
      break;
    }
    shift = d;
  }
  return { shift, x: shift * x, z: shift * z, roll: -shift * 0.27 };
}
