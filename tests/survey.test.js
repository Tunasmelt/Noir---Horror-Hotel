import test from "node:test";
import assert from "node:assert/strict";
import { survey } from "../tools/survey.js";
import { sameLevel } from "../shared/levels.js";
import { spatial, sounds } from "../src/engine/noises.js";
import { stepMix } from "../src/engine/sound.js";
import { start } from "../shared/match.js";
test("10 cm flood from each floor reaches all practice starts and lift landings", () => {
  const floors = survey();
  assert.equal(new Set(floors.flatMap((f) => f.areas)).size, 17);
  for (const f of floors) assert.deepEqual(f.unreachable, []);
});
test("cross-floor actors and footsteps cannot leak into the linen corridor", () => {
  const s = start([0, 1]);
  const a = { x: 16, z: -11, id: 1 },
    b = { x: 30.6, z: -9.4, motion: "Walk", id: 2 };
  assert.equal(sameLevel(a, b), false);
  assert.equal(sameLevel(a, { x: -13, z: -11 }), true);
  assert.equal(stepMix(s, a, b, 0), undefined);
  assert.equal(spatial(s, a, 0, b, "slide", 1, 18), undefined);
});
test("gate motor and final latch play once per nearby gate despite duplicate packets", () => {
  const s = start([0, 1]);
  const hear = sounds(),
    events = [];
  const listen = () =>
    hear(s, { x: 4, z: 17 }, Math.PI, (e) => events.push(e.finish));
  listen();
  s.sent = true;
  for (const age of [0, 0, 0.14, 0.54, 1.35, 1.35]) {
    s.gateAge = age;
    listen();
  }
  assert.deepEqual(events, ["slide", "slide", "relay", "relay"]);
});
import inventory from "../assets/scene-inventory.json" with { type: "json" };
import { passages, blocked } from "../shared/world.js";
for (const { x } of passages)
  test("cross passage clear at foot, chest and head height x=" + x, () => {
    const s = start([0, 1]);
    for (let z = -1; z <= 1; z += 0.05)
      for (const side of [-0.55, 0, 0.55])
        assert.equal(blocked(s, x + side, z), false);
    const obstacles = inventory.instances.filter(
      ([, , , cx, y, z, w, h, d]) =>
        Math.abs(cx - x) < 0.85 + w / 2 &&
        Math.abs(z) < 0.72 + d / 2 &&
        y - h / 2 < 2.2 &&
        y + h / 2 > 0.12,
    );
    assert.deepEqual(obstacles, []);
  });
