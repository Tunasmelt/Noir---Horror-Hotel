import { changeCover, advanceCover, advanceSearch } from "./cover.js";
import {
  alignment,
  partner,
  advancePartner,
  updateReaction,
} from "./partner.js";
import { advanceStation, operation } from "./stations.js";
import { reactions } from "./traces.js";
import { advanceFixtures, openFixture, wardrobe } from "./fixtures.js";
import { strike } from "./bell.js";
import { availableCell, canTake, facing } from "./battery.js";
import { recordPoint, cells } from "./placements.js";
import { animateDoor, tickDoors, latchEnd } from "./props.js";
import { durations, startGesture, tickGesture } from "./gestures.js";
import { injury } from "./injury.js";
import { service, tickHotel } from "./interactions.js";
import { doors, items, dist, visible, terminal, exits } from "./world.js";
export function start(ids) {
  return {
    time: 900,
    dark: 0,
    cool: 0,
    nextFault: 800 - Math.floor(Math.random() * 36),
    open: doors.map(() => false),
    found: [],
    taken: [],
    sent: false,
    players: ids.map((id, i) => ({
      id,
      hunter: !i,
      role: [
        "Silencer",
        "Detective",
        "Journalist",
        "Hacker",
        "Medic",
        "Insider",
      ][i],
      x: i ? (((i - 1) % 3) - 1) * 1.4 : 0,
      z: i ? 8 - Math.floor((i - 1) / 3) * 1.5 : -8,
      yaw: i ? 0 : Math.PI,
      pitch: 0,
      energy: 100,
      battery: 100,
      stride: 0,
      light: true,
    })),
  };
}
export const active = (p) => !p.out && !p.caught;
function reachable(s, p, i) {
  const item = items[i];
  return (
    facing(p, recordPoint(item, i)) &&
    dist(p, item) < 1.4 &&
    visible(s, p, item) &&
    Math.hypot(item.x - p.x, recordPoint(item, i).z - p.z) < 1.7
  );
}
function pickup(s, p, dt) {
  const g = p.gesture;
  if (!g || g.collected) return;
  if (g.cell) {
    const cell = cells.find((c) => c.id === g.cell);
    if (
      !active(p) ||
      p.hidden != null ||
      p.camera ||
      p.vault ||
      !canTake(s, p, cell)
    )
      delete p.gesture;
    else if (g.remaining - dt <= durations.collect * 0.6) {
      s.taken.push(g.cell);
      p.battery = Math.min(100, p.battery + 60);
      g.collected = true;
    }
    return;
  }
  if (g.record == null) return;
  const i = g.record;
  if (
    !active(p) ||
    p.hidden != null ||
    p.vault ||
    p.camera ||
    s.found.includes(i) ||
    s.found.length >= 3 ||
    !reachable(s, p, i)
  ) {
    delete p.gesture;
  } else if (g.remaining - dt <= durations.collect * 0.6) {
    s.found.push(i);
    g.collected = true;
  }
}
export function action(s, p) {
  const choice = choose(s, p);
  if (!choice) return;
  const [label, perform, point, prop] = choice;
  return [
    label,
    () => {
      if (
        prop?.door != null ||
        prop?.record != null ||
        prop?.cell ||
        prop?.hideSpot != null ||
        prop?.searchSpot != null ||
        prop?.partner != null
      ) {
        // Two use requests may have been offered against the same state.
        const current = choose(s, p);
        if (
          current?.[0] !== label ||
          current[3]?.door !== prop.door ||
          current[3]?.record !== prop.record ||
          current[3]?.cell !== prop.cell ||
          current[3]?.hideSpot !== prop.hideSpot ||
          current[3]?.searchSpot !== prop.searchSpot ||
          current[3]?.partner !== prop.partner
        )
          return;
      }
      perform?.();
      startGesture(p, label);
      if (prop?.station) {
        const kind = prop.station === "phone" ? "listen" : "operate";
        p.gesture = {
          kind,
          station: prop.station,
          intent: prop.intent,
          remaining: durations[kind],
        };
      }
      if (prop?.timer) p.gesture.timer = true;
      if (prop?.bell) p.gesture.bell = true;
      if (prop?.fixture) {
        p.gesture = {
          kind: "search",
          remaining: durations.search,
          fixture: prop.fixture,
        };
        if (prop.fixture.startsWith("ward")) openFixture(s, prop.fixture);
      }
      p.gesture.seq = p.actionSeq = (p.actionSeq || 0) + 1;
      if (point) p.gesture.target = point;
      if (prop?.door != null) animateDoor(s, p, prop.door, p.gesture.remaining);
      if (prop?.cell) p.gesture.cell = prop.cell;
      if (prop?.record != null) p.gesture.record = prop.record;
      if (prop?.searchSpot != null) p.gesture.searchSpot = prop.searchSpot;
      if (prop?.partner != null) p.gesture.partner = prop.partner;
    },
  ];
}
function choose(s, p) {
  if (
    !active(p) ||
    p.vault ||
    s.end ||
    (p.gesture?.fixture && !p.gesture.fixture.startsWith("ward")) ||
    p.cover ||
    p.gesture?.searchSpot != null ||
    p.gesture?.partner != null ||
    p.gesture?.station ||
    p.gesture?.timer ||
    p.gesture?.bell ||
    p.gesture?.kind === "collect"
  )
    return;
  if (p.hidden != null)
    return [
      "Leave hiding place",
      () => {
        changeCover(p, p.hidden, false, s);
      },
      wardrobe(p.hidden)?.point,
      wardrobe(p.hidden),
    ];
  if (p.camera) return ["Leave camera", () => (p.camera = false)];
  const near = (q) => dist(p, q) < 1.75 && visible(s, p, q);
  const target = partner(s, p);
  // At a crowded gate, looking squarely at the exit should not start a lateral rescue.
  if (target && !p.hunter && s.sent) {
    const gate = exits.find(near);
    if (gate) {
      const aim = alignment(p, gate, dist(p, gate));
      if (aim > 0.88 && aim > alignment(p, target, dist(p, target)) + 0.08)
        return ["Escape", () => (p.out = true)];
    }
  }
  if (target)
    return [
      p.hunter ? "Capture" : "Rescue",
      null,
      { x: target.x, z: target.z, y: 1.24 },
      { partner: target.id },
    ];
  if (!p.hunter) {
    const i = items.findIndex(
      (q, i) =>
        !s.found.includes(i) &&
        reachable(s, p, i) &&
        !s.players.some(
          (other) => other.gesture?.record === i && active(other),
        ),
    );
    if (i >= 0 && s.found.length < 3)
      return ["Collect record", null, recordPoint(items[i], i), { record: i }];
    if (!s.sent && s.found.length >= 3 && near(terminal))
      return operation(s, p, "radio", terminal, "Transmit");
    if (s.sent && exits.some(near)) return ["Escape", () => (p.out = true)];
  }
  const c = availableCell(s, p);
  if (c)
    return [
      "Take battery",
      null,
      { x: c.x, y: c.y + 0.108, z: c.z },
      { cell: c.id },
    ];
  const interaction = service(s, p);
  if (interaction) return interaction;
  const j = doors.findIndex(([x, z]) => dist(p, { x, z }) < 1.7);
  if (j >= 0) {
    const swing = s.swings?.[j];
    if (swing && !swing.blocked && swing.remaining > swing.duration * 0.54) {
      // The operator may change their mind at grip. Others wait for release.
      const g = p.gesture;
      if (
        swing.owner !== p.id ||
        g?.door !== j ||
        g.remaining > g.duration * 0.69
      )
        return;
    }
    const [x, z] = doors[j];
    if (
      s.open[j] &&
      s.players.some(
        (q) => !q.out && Math.abs(q.x - x) < 0.5 && Math.abs(q.z - z) < 1.35,
      )
    )
      return;
    return [
      s.open[j] ? "Close door" : "Open door",
      null,
      { x: x + (p.x < x ? -0.2 : 0.2), z: z + 0.72 * latchEnd(j), y: 1.04 },
      { door: j },
    ];
  }
}
export function resolve(s, dt) {
  if (s.end) return;
  s.time -= dt;
  // Round off sub-microsecond drift at the final server tick.
  if (s.time < 1e-7) s.time = 0;
  if (s.sent && s.gateAge != null) s.gateAge = Math.min(1.35, s.gateAge + dt);
  tickHotel(s, dt);
  tickDoors(s, dt);
  advanceFixtures(s, dt);
  reactions(s, dt);
  for (const q of s.players) {
    injury(q, dt);
    updateReaction(q, dt);
    advanceCover(s, q, dt);
  }
  for (const q of s.players) advanceSearch(s, q, dt);
  for (const q of s.players) advancePartner(s, q, dt);
  for (const q of s.players) {
    pickup(s, q, dt);
    advanceStation(s, q, dt);
    const g = q.gesture;
    if (g?.bell && !g.struck && g.remaining - dt <= durations.press * 0.61) {
      if (strike(s, q)) g.struck = true;
      else delete q.gesture;
    }
    tickGesture(q, dt);
  }
  const team = s.players.filter((p) => !p.hunter);
  if (team.filter((p) => p.out).length > team.length / 2)
    s.end = "Investigators escaped";
  else if (s.time <= 0 || !team.some(active)) s.end = "The Silencer wins";
}
