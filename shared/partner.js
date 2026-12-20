import { dist, visible } from "./world.js";
import { durations } from "./gestures.js";
import { ease } from "./props.js";
export const contactTime = (capture) => (capture ? 0.32 : 0.4);
export function alignment(a, b, d) {
  return d < 0.08
    ? 1
    : ((a.x - b.x) * Math.sin(a.yaw) + (a.z - b.z) * Math.cos(a.yaw)) / d;
}
function eligible(s, a, b, started = false) {
  if (
    !b ||
    (a.hunter && b.recoveryTime > 0) ||
    b.hunter ||
    b.out ||
    b.hidden != null ||
    b.cover ||
    b.vault ||
    !!b.caught === a.hunter ||
    a.out ||
    a.caught ||
    a.hidden != null ||
    a.camera ||
    a.vault
  )
    return false;
  const d = dist(a, b);
  return (
    d < (started ? 1.66 : 1.5) &&
    alignment(a, b, d) > (started ? 0.12 : 0.28) &&
    visible(s, a, b)
  );
}
export function partner(s, a) {
  let best,
    score = Infinity;
  for (const b of s.players) {
    if (
      !eligible(s, a, b) ||
      s.players.some(
        (p) => p.gesture?.partner === b.id && !p.gesture.committed && !p.caught,
      )
    )
      continue;
    const d = dist(a, b),
      cost = d + 0.85 * (1 - alignment(a, b, d));
    if (cost < score) {
      score = cost;
      best = b;
    }
  }
  return best;
}
export function captureState(target, capture) {
  if (capture && !target.caught) target.captures = (target.captures || 0) + 1;
  if (!capture && target.caught) target.rescues = (target.rescues || 0) + 1;
  target.caught = capture;
  target.recoveryTime = capture ? 0 : 1;
  target.camera = false;
  target.injured = capture ? 0 : 20;
  target.motion = capture ? "Captured" : "Idle";
  target.light = false;
  target.low = false;
  target.lean = target.boost = 0;
  target.reaction = { capture, age: 0 };
  delete target.gesture;
  delete target.queuedVault;
  delete target.heading;
  delete target.note;
}
export function updateReaction(p, dt) {
  if (p.recoveryTime > 0) p.recoveryTime = Math.max(0, p.recoveryTime - dt);
  if (p.reaction && (p.reaction.age += dt) >= 0.58) delete p.reaction;
}
export function collapse(p) {
  const r = p.reaction;
  if (!r) return Number(!!p.caught);
  const t = ease(0, 0.5, r.age);
  return r.capture ? t : 1 - t;
}
export function advancePartner(s, a, dt) {
  const g = a.gesture;
  if (g?.partner == null || g.committed) return;
  const b = s.players.find((q) => q.id === g.partner);
  if (!eligible(s, a, b, true)) {
    delete a.gesture;
    return;
  }
  if (durations.assist - g.remaining + dt + 1e-8 < contactTime(a.hunter))
    return;
  captureState(b, a.hunter);
  g.committed = true;
}
