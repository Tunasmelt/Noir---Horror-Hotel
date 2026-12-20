import { visible, dist, blocked } from "./world.js";
import { landing } from "./vault.js";

// Authored corners on the timed gallery route. These are approach points,
// never shortcuts through a solid. We use the ordinary movement controller.
const corners = [-1, 1].flatMap((side) =>
  [-4.83, -7.94].map((z) => ({ x: side * 2.56, z })),
);
function walkable(s, a, b) {
  const count = Math.ceil(dist(a, b) / 0.14);
  for (let i = 1; i <= count; i++) {
    if (
      blocked(
        s,
        a.x + ((b.x - a.x) * i) / count,
        a.z + ((b.z - a.z) * i) / count,
      )
    )
      return false;
  }
  return true;
}
function detour(s, h, target) {
  let shortest = Infinity,
    next;
  for (const a of corners) {
    if (dist(h, a) < 0.17 || !walkable(s, h, a)) continue;
    for (const b of corners) {
      if (!walkable(s, a, b) || !walkable(s, b, target)) continue;
      const cost = dist(h, a) + dist(a, b) + dist(b, target);
      if (cost < shortest) {
        shortest = cost;
        next = a;
      }
    }
  }
  return next;
}
export function pursuit(s, h, p, dt) {
  const mind = s.trial;
  const seen = p.hidden == null && visible(s, h, p);
  const heard =
    p.hidden == null && (p.vault || (p.motion === "Sprint" && dist(h, p) < 8));
  const sameSide = (p.z > -6.5) === (h.z > -6.5);
  if (seen || heard) {
    const lead =
      seen && p.motion === "Sprint" && Number.isFinite(p.direction) ? 0.36 : 0;
    const x = p.x + lead * Math.sin(p.direction ?? 0);
    mind.lastKnown = { x: blocked(s, x, p.z) ? p.x : x, z: p.vault?.to ?? p.z };
    mind.memory = 1.55;
  } else mind.memory = Math.max(0, (mind.memory || 0) - dt);
  const goal = mind.memory > 0 ? mind.lastKnown : { x: 0, z: -4.88 };
  const chase = { x: 0, z: -1, run: true, light: false, yaw: h.yaw };
  if (h.vault) return chase;
  const crossing = h.z > -6.5 && goal.z < -7;
  let target = goal;
  if (crossing && Math.abs(h.x) < 0.54 && h.energy >= 22 && !h.tired) {
    const clear = landing(s, { ...h, yaw: 0 }) != null;
    if (
      clear ||
      h.z > -5.15 ||
      (p.vault && !sameSide) ||
      (p.vault && dist(h, p) < 4)
    ) {
      chase.yaw = 0;
      chase.vault = clear;
      return chase;
    }
  }
  if (!walkable(s, h, goal)) {
    mind.replan = (mind.replan || 0) - dt;
    if (!mind.corner || mind.replan <= 0 || dist(h, mind.corner) < 0.22) {
      mind.corner = detour(s, h, goal);
      mind.replan = 0.23;
    }
    target = mind.corner || goal;
  } else delete mind.corner;
  if (dist(h, target) < 0.12) return { ...chase, z: 0, run: false };
  chase.yaw = Math.atan2(h.x - target.x, h.z - target.z);
  return chase;
}
