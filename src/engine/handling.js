import { blocked } from "../../shared/world.js";
import { doors, ease, panelHit } from "../../shared/props.js";
// Sweep the camera-to-lamp segment. Side offset follows the right shoulder.
// Use the existing door and furniture footprints so this works in Lite too.
export function clearance(s, p, yaw, pitch, offset) {
  if (!p || p.vault || p.hidden != null || p.camera || p.caught || p.out)
    return 0;
  const sn = Math.sin(yaw),
    cs = Math.cos(yaw);
  let moving = false;
  for (const id in s.swings)
    if (!s.swings[id].blocked) {
      moving = true;
      break;
    }
  for (let i = 0; i <= 14; i++) {
    const d = 0.22 + 0.05 * i,
      forward = d * Math.max(0.53, Math.cos(pitch)),
      side = 0.154 * d;
    const x = p.x + (offset?.x || 0) + cs * side - sn * forward,
      z = p.z + (offset?.z || 0) - sn * side - cs * forward;
    // Lead a moving leaf by up to two network ticks so the wrist can fold.
    if (blocked(s, x, z, 0.066)) return 1 - ease(0.29, 0.92, d);
    if (moving)
      for (const j in s.swings) {
        if (
          s.swings[j].blocked ||
          Math.abs(doors[j][0] - x) > 2.5 ||
          Math.abs(doors[j][1] - z) > 3.2
        )
          continue;
        // A fast latch edge can cross the whole barrel between 40 ms samples.
        for (let k = 1; k <= 8; k++)
          if (panelHit(s, j, x, z, 0.066, k * 0.01))
            return 1 - ease(0.29, 0.92, d);
      }
  }
  return 0;
}
export function handling() {
  let value = 0,
    velocity = 0,
    lastX,
    lastZ;
  return (s, p, yaw, pitch, dt, reduced, offset) => {
    const target = clearance(s, p, yaw, pitch, offset);
    if (
      reduced ||
      lastX == null ||
      Math.hypot(lastX - p.x, lastZ - p.z) > 1.8 ||
      p.camera ||
      p.hidden != null
    ) {
      value = target;
      velocity = 0;
    } else {
      const w = target > value ? 32 : 17,
        t = Math.min(0.1, dt),
        error = value - target,
        r = velocity + w * error,
        e = Math.exp(-w * t);
      value = target + (error + t * r) * e;
      velocity = (velocity - w * t * r) * e;
    }
    lastX = p.x;
    lastZ = p.z;
    return Math.min(1, Math.max(0, value));
  };
}
// Both end poses remain exact. The wrist clears the lip before the fingers close.
export function reachArc(t, release) {
  const span = 4 * t * (1 - t);
  return {
    x: -0.032 * span,
    y: (release ? -0.041 : 0.044) * span,
    z: 0.028 * span,
    roll: (release ? 0.11 : -0.13) * span,
  };
}
