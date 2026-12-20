// Ground-floor service shutter and the independent gallery lighting circuit.
import { visible, dist } from "./world.js";
import { panels, nearGate } from "./foyer.js";
export function houseStep(s, dt) {
  s.dim = Math.max(0, (s.dim || 0) - dt);
  const gate = s.shutter;
  if (!gate) return;
  gate.lock = Math.max(0, gate.lock - dt);
  gate.remaining = s.dark > 0 ? 0 : Math.max(0, gate.remaining - dt);
  const held =
    gate.drop <= 0.16 &&
    s.players.some(
      (p) => !p.out && p.hidden == null && nearGate(p.x, p.z, 0.36),
    );
  gate.waiting = held && gate.remaining > 0;
  // Do not drive the shutter through a waiting player, even at the last tick.
  if (gate.remaining <= 0 || held)
    gate.drop = Math.max(0, gate.drop - dt / 0.59);
  else gate.drop = Math.min(1, gate.drop + dt / 0.75);
  if (!gate.lock && !gate.drop) delete s.shutter;
}
function reachable(s, p, q) {
  const d = dist(p, q);
  return (
    d < 1.28 &&
    (p.x - q.x) * q.nx > 0.12 &&
    (p.x - q.x) * Math.sin(p.yaw) + (p.z - q.z) * Math.cos(p.yaw) > 0.72 * d &&
    visible(s, p, q)
  );
}
export function houseAction(s, p) {
  for (const [station, q] of Object.entries(panels)) {
    if (!reachable(s, p, q)) continue;
    const light = station === "gallery";
    const intent = light ? (s.dim > 0 ? "restore" : "dim") : "shut";
    if (
      s.players.some(
        (other) => other.gesture?.intent === intent && !other.gesture.committed,
      )
    )
      return;
    const label = s.dark
      ? "Check power"
      : light
        ? s.dim > 0
          ? "Restore gallery"
          : "Dim gallery"
        : s.shutter
          ? "Check shutter"
          : "Close shutter";
    return [
      label,
      null,
      q,
      { station, intent: s.dark || (!light && s.shutter) ? "status" : intent },
    ];
  }
}
export function pressHouse(s, p, g, elapsed) {
  const q = panels[g.station];
  if (!reachable(s, p, q)) {
    delete p.gesture;
    return;
  }
  if (g.committed || elapsed + 1e-8 < 0.31) return;
  const say = (note) => {
    p.note = note;
    p.noteTime = 2;
  };
  if (s.dark > 0) say("No power");
  else if (g.station === "gallery") {
    if (g.intent === "dim" && !s.dim) s.dim = 15;
    else if (g.intent === "restore") s.dim = 0;
    say(s.dim ? "Gallery dimmed · 15 s" : "Gallery lights on");
  } else if (g.intent === "shut" && !s.shutter) {
    s.shutter = { remaining: 8, lock: 18, drop: 0, waiting: false };
    say("Shutter armed · 8 s");
  } else
    say(
      s.shutter?.waiting
        ? "Clear the passage"
        : s.shutter
          ? "Reset in " + Math.ceil(s.shutter.lock) + " s"
          : "Shutter ready",
    );
  g.committed = true;
}
