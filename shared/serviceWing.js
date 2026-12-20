import { visible, dist } from "./world.js";
export const equipment = {
  watch: { x: 12.55, y: 1.21, z: -5.32, name: "Linen CCTV" },
  hood: { x: 12.26, y: 1.28, z: 4.62, name: "Extractor", duration: 8 },
  spin: { x: 12.13, y: 1.26, z: -16.67, name: "Washer", duration: 10 },
};
export const machines = ["hood", "spin"];
function inReach(s, p, q) {
  const d = dist(p, q);
  return (
    q.x - p.x > 0.13 &&
    d < 1.31 &&
    (p.x - q.x) * Math.sin(p.yaw) + (p.z - q.z) * Math.cos(p.yaw) > 0.73 * d &&
    visible(s, p, q)
  );
}
export function equipmentAction(s, p) {
  for (const [station, q] of Object.entries(equipment)) {
    if (!inReach(s, p, q) || (station === "watch" && p.hunter)) continue;
    const intent = s.dark
      ? "check"
      : station === "watch"
        ? "view"
        : s[station]
          ? "stop"
          : "start";
    if (
      s.players.some(
        (a) => a.gesture?.station === station && !a.gesture.committed,
      )
    )
      return;
    const label =
      intent === "check"
        ? "Check power"
        : intent === "view"
          ? "View linen camera"
          : (intent === "start" ? "Start " : "Stop ") + q.name.toLowerCase();
    return [label, null, q, { station, intent }];
  }
}
export function operateEquipment(s, p, g, t) {
  const id = g.station,
    q = equipment[id];
  if (!inReach(s, p, q)) {
    delete p.gesture;
    return;
  }
  if (!g.committed && t >= 0.31) {
    g.committed = true;
    if (s.dark || g.intent === "check") {
      p.note = s.dark ? "No power" : "Power restored";
      p.noteTime = 1.5;
      return;
    }
    if (id === "watch") {
      g.ready = !p.hunter;
      return;
    }
    if (g.intent === "start" && !s[id]) s[id] = q.duration;
    if (g.intent === "stop") delete s[id];
    p.note = q.name + (s[id] ? " running" : " stopped");
    p.noteTime = 1.5;
  }
  if (id === "watch" && g.ready && t >= 0.56 && !s.dark && !p.hunter) {
    p.camera = "linen";
    p.light = false;
    delete p.gesture;
  }
}
export function serviceStep(s, dt) {
  for (const id of machines)
    if (s[id]) {
      s[id] -= dt;
      if (s.dark || s[id] <= 0) delete s[id];
    }
  if (s.dark)
    for (const p of s.players) {
      p.camera = false;
      if (p.gesture?.station === "watch") p.gesture.ready = false;
    }
}
