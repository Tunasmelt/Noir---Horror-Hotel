import { openFixture } from "./fixtures.js";
import { arrival } from "./spacing.js";
import { durations } from "./gestures.js";
import { hiding, visible, dist } from "./world.js";
import { ease } from "./props.js";
import { captureState } from "./partner.js";
export function changeCover(p, spot, entering, s) {
  if (!entering) Object.assign(p, arrival(s, p, p.x, p.z));
  const bed = hiding[spot].name === "bed";
  const old = p.cover;
  p.cover = {
    spot,
    entering,
    age: 0,
    duration: bed ? 1 : 0.8,
    from: old ? progress(old) : entering ? 0 : 1,
    yaw: p.yaw,
  };
  if (entering) p.hidden = spot;
  else delete p.hidden;
  p.motion = "Idle";
  p.light = false;
  p.lean = p.boost = 0;
  delete p.queuedVault;
}
function progress(c) {
  const u = Math.min(1, c.age / c.duration);
  return c.from + (Number(c.entering) - c.from) * u;
}
export function coverPose(p) {
  const c = p.cover;
  if (!c) return;
  const h = hiding[c.spot],
    bed = h.name === "bed",
    t = progress(c);
  const slide = bed ? ease(0.52, 0.98, t) : ease(0.24, 0.74, t);
  const flat = bed ? ease(0.08, 0.5, t) : 0;
  const mix = ease(0, 1, t);
  const face = bed ? (-(h.exit ?? 1) * Math.PI) / 2 : Math.PI;
  const turn = bed ? ease(0.01, 0.44, t) : ease(0.28, 0.78, t);
  const angle = face - c.yaw;
  const yaw = c.yaw + Math.atan2(Math.sin(angle), Math.cos(angle)) * turn;
  return {
    bed,
    flat,
    mix,
    slide,
    yaw,
    t,
    x: p.x + (h.x - (bed ? (h.exit ?? 1) * 1.42 : 0) - p.x) * slide,
    z: p.z + (h.z - (bed ? 0 : 0.57) - p.z) * slide,
  };
}
export function advanceCover(s, p, dt) {
  if (p.cover && (p.cover.age += dt) >= p.cover.duration - 1e-8) delete p.cover;
}
export function advanceSearch(s, p, dt) {
  const g = p.gesture;
  if (!p.hunter || g?.searchSpot == null || g.searched) return;
  const h = hiding[g.searchSpot];
  if (p.caught || p.out || p.vault || dist(p, h) >= 1.53 || !visible(s, p, h)) {
    delete p.gesture;
    return;
  }
  if (durations.search - g.remaining + dt < 0.3) return;
  g.searched = true;
  const target = s.players.find((q) => q.hidden === g.searchSpot);
  if (target) {
    // A successful search starts a full exit after the panel has opened.
    // Renew its hold at the current travel so it cannot close on the actor.
    if (g.fixture?.startsWith("ward")) openFixture(s, g.fixture);
    changeCover(target, g.searchSpot, false, s);
    captureState(target, true);
    p.note = "Investigator captured";
  } else p.note = "Empty " + h.name;
  p.noteTime = 2;
}
