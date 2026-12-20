import { sameLevel } from "../../shared/levels.js";
import { machines, equipment } from "../../shared/serviceWing.js";
import { opening } from "../../shared/foyer.js";
import { piles, hooks } from "../../shared/traces.js";
import { exits, dist, visible } from "../../shared/world.js";
import { pantry } from "../../shared/fixtures.js";
export function timerRinging(s) {
  return s.timer?.remaining <= 8 && s.timer.remaining > 6.4;
}
export function spatial(s, ear, yaw, point, finish, volume, range) {
  const d = dist(ear, point);
  if (!sameLevel(ear, point) || ear.out || d > range) return;
  const clear = visible(s, ear, point);
  const pan =
    ((point.x - ear.x) * Math.cos(yaw) - (point.z - ear.z) * Math.sin(yaw)) /
    Math.max(d, 1);
  return {
    finish,
    pan,
    volume: (volume * (clear ? 1 : 0.3)) / (1 + 0.022 * d * d),
    cutoff: clear ? 6500 : 950,
  };
}
// Network packets repeat. Play each phase once, including after a dropped frame.
export function sounds() {
  const events = new Map();
  let lastGate;
  let prevDrop = 0,
    shutterMotion = 0;
  let alarm,
    wound,
    last = new Set();
  return (s, ear, yaw, play) => {
    const emitted = new Set();
    const cue = (point, name, gain, range) => {
      const mix = spatial(s, ear, yaw, point, name, gain, range);
      if (mix) play(mix, 0);
    };
    const age = s.sent ? s.gateAge : undefined;
    if (age != null) {
      if (age < 0.28 && (lastGate == null || age < lastGate))
        for (const gate of exits) cue(gate, "slide", 0.58, 12);
      if (lastGate != null && lastGate < 1.35 && age >= 1.35)
        for (const gate of exits) cue(gate, "relay", 0.44, 10);
    }
    lastGate = age;
    for (const id of machines) {
      const tick = Math.ceil(s[id] * 2);
      if (!s[id]) events.delete(id);
      else if (events.get(id) !== tick) {
        events.set(id, tick);
        cue(equipment[id], id, 0.84, 14);
      }
    }
    const drop = s.shutter?.drop ?? 0,
      delta = Math.sign(drop - prevDrop);
    if (delta && shutterMotion !== delta) cue(opening, "slide", 0.79, 14);
    if (prevDrop < 1 && drop === 1) cue(opening, "relay", 0.85, 12);
    prevDrop = drop;
    shutterMotion = delta;
    for (const [group, points, name] of [
      [s.scuffs, piles, "rustle"],
      [s.rattles, hooks, "jingle"],
    ]) {
      points.forEach(([x, z], i) => {
        const e = group?.[i],
          key = name + i;
        if (!e) {
          events.delete(key);
          return;
        }
        if (e.age < 0.22 && events.get(key) !== e.seq)
          cue({ x, z }, name, 0.54, 11);
        events.set(key, e.seq);
      });
    }
    for (const p of s.players) {
      const g = p.gesture;
      if (g?.station && g.committed) {
        const key = p.id + "/" + g.station + "/" + g.seq;
        const sound =
          g.station === "phone"
            ? "handset"
            : g.station === "radio"
              ? "carrier"
              : g.station.startsWith("lift")
                ? "chime"
                : "relay";
        const stages = [[key, sound, g.station === "phone" ? 0.42 : 0.64]];
        if (g.heard) stages.push([key + "/line", "dial", 0.21]);
        if (g.returned) stages.push([key + "/down", "handset", 0.49]);
        for (const [event, sample, gain] of stages) {
          emitted.add(event);
          if (!last.has(event) && !(sample === "dial" && ear.id !== p.id))
            cue(g.target, sample, gain, 10);
        }
        continue;
      }
      if (!g?.target || !(g.door != null || g.fixture)) continue;
      if (g.fixture && !g.committed && !g.fixture.startsWith("ward")) continue;
      const key = p.id + "/" + (g.fixture ?? g.door) + "/" + g.kind;
      emitted.add(key);
      if (!last.has(key))
        cue(g.target, g.fixture ? "slide" : "winder", 0.35, 10);
    }
    last = emitted;
    if (!s.timer) {
      alarm = wound = undefined;
      return;
    }
    if (wound !== s.timer.seq && s.timer.remaining > 11.5) {
      cue(pantry, "winder", 0.46, 5);
      wound = s.timer.seq;
    }
    if (timerRinging(s) && alarm !== s.timer.seq) {
      cue(pantry, "alarm", 0.73, 18);
      alarm = s.timer.seq;
    }
  };
}
