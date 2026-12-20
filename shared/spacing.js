import { blocked, visible } from "./world.js";
import { reserved } from "./vault.js";
export const separation = 0.6;
function solid(p, q) {
  return (
    p.id !== q.id &&
    !q.out &&
    !q.vault &&
    (q.hidden == null ||
      (q.cover?.entering && q.cover.age < 0.5 * q.cover.duration))
  );
}
function clear(s, p, x, z, escape = false) {
  return (
    !blocked(s, x, z) &&
    !reserved(s, p, x, z) &&
    s.players.every(
      (q) =>
        !solid(p, q) ||
        Math.hypot(x - q.x, z - q.z) + 1e-8 >=
          (escape
            ? Math.min(separation, Math.hypot(p.x - q.x, p.z - q.z))
            : separation),
    )
  );
}
// Project inward travel onto the tangent. Do not apply impulses to a peer
// whose movement could already have been acknowledged on another client.
export function walk(s, p, dx, dz) {
  const count = Math.ceil(Math.hypot(dx, dz) / 0.16);
  for (let i = 0; i < count; i++) {
    let a = dx / count,
      b = dz / count;
    for (const q of s.players) {
      if (!solid(p, q)) continue;
      const x = p.x - q.x,
        z = p.z - q.z,
        d = Math.hypot(x, z);
      if (d < 1e-6 || d > separation + 0.16) continue;
      const inward = (a * x + b * z) / d,
        remove = Math.min(0, inward + Math.max(0, d - separation));
      a -= (remove * x) / d;
      b -= (remove * z) / d;
    }
    if (Math.hypot(a, b) < 1e-7) break;
    if (clear(s, p, p.x + a, p.z + b, true)) {
      p.x += a;
      p.z += b;
    } else {
      if (Math.abs(a) > 1e-7 && clear(s, p, p.x + a, p.z, true)) p.x += a;
      if (Math.abs(b) > 1e-7 && clear(s, p, p.x, p.z + b, true)) p.z += b;
    }
  }
}
export function arrival(s, p, x, z) {
  if (clear(s, p, x, z)) return { x, z };
  for (const r of [0.66, 1.04, 1.36])
    for (let i = 0; i < 12; i++) {
      const theta = (i * Math.PI) / 6,
        goal = { x: x + r * Math.cos(theta), z: z + r * Math.sin(theta) };
      if (clear(s, p, goal.x, goal.z) && visible(s, { x, z }, goal))
        return goal;
    }
}

// Fan out across the landing before filling the next row. Occupants can
// still move between the two outer columns when earlier arrivals wait.
export function liftArrival(s, p, x, z) {
  const forward = Math.abs(x) > 25 ? -1 : 1;
  for (const depth of [0, 1.12]) {
    for (const offset of [0, 1.24, -1.24]) {
      const goal = { x: x + offset, z: z + forward * depth };
      if (clear(s, p, goal.x, goal.z) && visible(s, { x, z }, goal))
        return goal;
    }
  }
  return arrival(s, p, x, z);
}
