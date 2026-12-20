import { floorAt, footing } from "./floor.js";
import { lamp } from "./battery.js";
import { spend, recover } from "./stamina.js";
import { sprintDistance, steer } from "./pace.js";
import { strideLength } from "./gait.js";
import { vault } from "./vault.js";
import { walk } from "./spacing.js";
export function move(s, p, k, dt) {
  if (p.hidden != null || p.camera || p.cover) {
    p.boost = 0;
    delete p.queuedVault;
    recover(p, dt);
    p.light = false;
    p.motion = p.camera ? "Idle" : "Crouch";
    return;
  }
  p.yaw = k.yaw;
  p.pitch = k.pitch ?? 0;
  p.lean = k.lean || 0;
  p.low = k.low;
  if (vault(s, p, k, dt)) {
    lamp(p, k.light, dt);
    if (p.vault) p.boost = 0;
    return;
  }
  const len = Math.hypot(k.x, k.z);
  const run = len && !p.injured && !p.low && k.run && !p.tired;
  p.motion = p.injured && p.low ? "Prone" : p.low ? "Crouch" : "Idle";
  lamp(p, k.light, dt);
  if (!len || p.low || p.injured || p.tired) p.boost = 0;
  if (!len) return recover(p, dt);
  const ox = p.x,
    oz = p.z;
  const c = Math.cos(p.yaw),
    a = Math.sin(p.yaw);
  const heading = steer(
    p,
    (k.x * c + k.z * a) / len,
    (k.z * c - k.x * a) / len,
    dt,
  );
  const distance = p.injured
    ? (p.low ? 0.82 : 1.94) * dt
    : p.low
      ? 1.7 * dt
      : sprintDistance(p, run, dt);
  const travel = distance * (p.hunter ? 1.09 : 1);
  walk(s, p, heading.x * travel, heading.z * travel);
  if (p.x !== ox || p.z !== oz) {
    if (run) spend(p, dt * 20);
    else recover(p, dt);
    p.motion = p.injured
      ? p.low
        ? "Crawl"
        : "Limp"
      : p.low
        ? "Sneak"
        : run
          ? "Sprint"
          : "Walk";
    p.stride =
      (p.stride || 0) +
      Math.hypot(p.x - ox, p.z - oz) /
        (strideLength[p.motion] *
          footing[floorAt({ x: (p.x + ox) / 2, z: (p.z + oz) / 2 })].length);
    p.direction = Math.atan2(p.x - ox, p.z - oz);
  } else {
    p.boost = 0;
    recover(p, dt);
  }
}
