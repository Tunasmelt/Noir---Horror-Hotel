import test from "node:test";
import assert from "node:assert/strict";
import { start } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { liftArrival, separation } from "../shared/spacing.js";
import { dist, lifts, blocked } from "../shared/world.js";
import { prediction } from "../shared/prediction.js";
const k = { x: 0, z: -1, yaw: 0, run: true };
test("head-on sprint stops, including prediction and large frames, and retreat remains possible", () => {
  const s = start([0, 1, 2]),
    [, a, b] = s.players;
  Object.assign(a, { x: 0, z: 5 });
  const saved = structuredClone(s);
  const predict = prediction();
  for (let i = 0; i < 4; i++) predict.record(k);
  assert.ok(dist(predict.read(s, b, 0), a) >= separation - 1e-7);
  assert.deepEqual(s, saved);
  move(s, b, k, 1);
  assert.ok(Math.abs(dist(a, b) - separation) < 1e-7);
  move(s, b, k, 0.04);
  assert.equal(b.motion, "Idle");
  move(s, b, { ...k, z: 1 }, 0.04);
  assert.ok(dist(a, b) > 0.7);
});
test("two walking investigators brush past without swapping through each other", () => {
  const s = start([0, 1, 2]),
    [, a, b] = s.players;
  Object.assign(a, { x: -0.11, z: 6.85 });
  Object.assign(b, { x: 0.11, z: 3.2 });
  for (let j = 0; j < 30; j++)
    for (const q of [a, b]) {
      move(s, q, { ...k, run: false, yaw: q === a ? 0 : Math.PI }, 0.04);
      assert.ok(dist(a, b) >= separation - 1e-7);
    }
  assert.ok(a.z < b.z && a.x < -0.25 && b.x > 0.25);
});
test("lift landings leave space for six without stepping through scenery", () => {
  for (const l of lifts) {
    const s = start([1, 2, 3, 4, 5, 6]);
    for (const [i, p] of s.players.entries()) {
      const point = liftArrival(s, p, ...l.to);
      assert.ok(point && !blocked(s, point.x, point.z));
      Object.assign(p, point);
      assert.ok(
        s.players.slice(0, i).every((q) => dist(p, q) >= separation - 1e-7),
      );
    }
  }
});
test("concealed and escaped players do not block the aisle, a captured player does", () => {
  for (const state of [{ out: true }, { hidden: 2 }, { caught: true }]) {
    const s = start([0, 1, 2]),
      [, a, b] = s.players;
    Object.assign(a, { x: 0, z: 6 }, state);
    move(s, b, k, 0.65);
    assert.equal(b.z > 6, !!state.caught);
  }
});
