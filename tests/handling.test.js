import { test } from "node:test";
import assert from "node:assert/strict";
import { clearance, handling, reachArc } from "../src/engine/handling.js";
import { start } from "../shared/match.js";
test("torch folds toward the chest at a wall and relaxes in a clear passage without changing the player", () => {
  const s = start([1, 2]),
    p = s.players[1];
  Object.assign(p, { x: -3.46, z: 5, yaw: Math.PI / 2 });
  const base = structuredClone(p);
  assert.ok(clearance(s, p, p.yaw, 0) > 0.55);
  s.open[1] = true;
  assert.equal(clearance(s, p, p.yaw, 0), 0);
  for (const hz of [30, 60, 120]) {
    const step = handling();
    let last = 0;
    step(s, p, p.yaw, 0, 1 / hz, false);
    s.open[1] = false;
    for (let i = 0; i < hz / 3; i++) {
      const v = step(s, p, p.yaw, 0, 1 / hz, false);
      assert.ok(v >= last && v <= 1);
      last = v;
    }
    assert.ok(last > 0.55);
    s.open[1] = true;
    assert.equal(step(s, p, p.yaw, 0, 1 / hz, true), 0);
  }
  assert.deepEqual(p, base);
});
test("wrists arc above an edge on approach, then drop below it on release", () => {
  for (const t of [0, 1])
    for (const v of Object.values(reachArc(t, false))) assert.ok(!v);
  assert.ok(reachArc(0.5, false).y > 0.03 && reachArc(0.5, true).y < 0);
});
