import { guests } from "./guests.js";
import { drawers, dist, visible, hiding } from "./world.js";
import { facing } from "./battery.js";
import { fixtureFraction } from "./props.js";
export const pantry = { x: 12.04, y: 0.813, z: 7.71 };
const drawerAnchor = (i) => ({
  x: drawers[i].x - 0.46,
  y: 0.757,
  z: drawers[i].z + 0.008,
});
function canReach(s, p, id) {
  const point = id === "pantry" ? pantry : drawerAnchor(+id.at(-1));
  return dist(p, point) < 1.53 && visible(s, p, point) && facing(p, point);
}
export function wardrobe(j) {
  const h = hiding[j];
  if (!["wardrobe", "locker"].includes(h?.name)) return;
  return {
    fixture: "ward" + j,
    point: { x: h.x - 0.123, y: 1.19, z: h.z - 0.04 },
  };
}
const storageIds = [...guests.map((_, i) => "drawer" + i), "pantry"];
export function storage(s, p) {
  for (const id of storageIds) {
    if (!canReach(s, p, id)) continue;
    const kitchen = id === "pantry";
    if (
      kitchen &&
      fixtureFraction(s, id) === 1 &&
      s.fixtures[id].age < 5.4 &&
      !s.timer?.remaining
    )
      return [
        "Wind timer",
        null,
        { x: 12.17, y: 0.525, z: pantry.z },
        { timer: true },
      ];
    if (s.fixtures?.[id]) return;
    return [
      kitchen ? "Open cupboard" : "Search drawers",
      null,
      kitchen ? pantry : drawerAnchor(+id.at(-1)),
      { fixture: id },
    ];
  }
}
export function openFixture(s, id) {
  s.fixtures ??= {};
  s.fixtures[id] = { age: 0, start: fixtureFraction(s, id) };
}
export function advanceFixtures(s, dt) {
  if (s.timer) s.timer.remaining = Math.max(0, s.timer.remaining - dt);
  for (const [key, value] of Object.entries(s.fixtures || {})) {
    value.age += dt;
    if (
      value.age >= (key.startsWith("ward") ? 0.8 : key === "pantry" ? 6 : 2.7)
    )
      delete s.fixtures[key];
  }
  for (const p of s.players) {
    const g = p.gesture,
      id = g?.fixture;
    if (g?.timer && !g.committed) {
      if (
        p.caught ||
        p.out ||
        p.hidden != null ||
        p.camera ||
        p.vault ||
        s.timer?.remaining ||
        fixtureFraction(s, "pantry") < 0.99 ||
        !canReach(s, p, "pantry")
      )
        delete p.gesture;
      else if (g.remaining - dt <= 0.25) {
        s.timer = { seq: (s.timer?.seq || 0) + 1, remaining: 12 };
        g.committed = true;
        p.note = "Timer wound · Rings in 4 seconds";
        p.noteTime = 1.6;
      }
    }
    if (!id || g.committed || id.startsWith("ward")) continue;
    if (
      p.caught ||
      p.out ||
      p.hidden != null ||
      p.camera ||
      p.vault ||
      s.fixtures?.[id] ||
      !canReach(s, p, id)
    ) {
      delete p.gesture;
      continue;
    }
    if (g.remaining - dt > 0.57) continue;
    openFixture(s, id);
    s.fixtures[id].age = Math.max(0, dt + 0.57 - g.remaining);
    g.committed = true;
    if (id.startsWith("drawer")) {
      p.note = "Staff memo · " + guests[+id.at(-1)].clue;
      p.noteTime = 2.4;
    }
  }
}
