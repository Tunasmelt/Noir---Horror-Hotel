import { Vector3 } from "three";
import { hiding } from "../../shared/world.js";
import { ease } from "../../shared/props.js";
import { durations } from "../../shared/gestures.js";
import { coverPose } from "../../shared/cover.js";

// Keep the investigator's lamp low through the turn, including a reversed entry.
export function coverStow(p) {
  if (!p.cover) return Number(p.hidden != null);
  const t = coverPose(p).t;
  return ease(0, 0.185, t);
}

// During the low part of a bed slide the palms brace on the rug.
// Anchor each side independently so looking around doesn't rotate the rug.
export function floorBrace(p, camera, reduced) {
  const c = coverPose(p);
  if (reduced || !c?.bed || p.caught) return;
  const t = c.t;
  const load = ease(0.43, 0.55, t) * (1 - ease(0.68, 0.91, t));
  const side = hiding[p.cover.spot].exit ?? 1;
  const local = (sign) =>
    camera.worldToLocal(
      new Vector3(p.x + side * 0.41, 0.035, p.z + sign * side * 0.125),
    );
  return {
    left: local(-1),
    right: local(1),
    load,
    reflect: t >= 0.34 && t <= 0.93,
    stow: 0,
    fov: camera.fov,
  };
}

// Search pitch and height are visual only. Release smoothly if a step cancels the search.
export function searchView() {
  let blend = 0;
  return (p, dt, reduced) => {
    const g = p.gesture;
    const bed = hiding[g?.searchSpot]?.name === "bed";
    const age = bed ? durations.search - g.remaining : 0;
    const weight = ease(0, 0.31, age) * (1 - ease(0.42, 0.81, age));
    if (reduced || p.camera || p.caught || p.out || p.vault || p.cover)
      blend = 0;
    else if (bed) blend = weight;
    else blend = Math.max(0, blend - dt / 0.22);
    return blend;
  };
}

// Bed fronts are 2.03 m from the centre marker minus half the 3.58 m frame.
// Reach near the searching hand and keep the middle of the gap clear.
export function searchContact(p, target) {
  const h = hiding[p.gesture?.searchSpot];
  if (h?.name !== "bed") return target;
  const side = h.exit ?? 1;
  return {
    x: h.x - 0.24 * side,
    y: 0.33,
    z: h.z + Math.max(-1.16, Math.min(1.16, p.z - h.z + 0.26 * side)),
  };
}
