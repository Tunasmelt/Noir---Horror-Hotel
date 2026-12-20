import test from "node:test";
import assert from "node:assert/strict";
import { blocked } from "../shared/world.js";
import { opening, banks } from "../shared/sky.js";
import { floorAt } from "../shared/floor.js";
import { start, resolve, action } from "../shared/match.js";
test("roof perimeter, banks, bypasses and catwalk", () => {
  const s = start([1, 2]);
  for (let x = 30; x <= 50; x += 0.1) {
    for (const z of [-10, 6]) assert.ok(blocked(s, x, z));
    if (x > 30.5 && x < 49.5) assert.ok(!blocked(s, x, -8));
  }
  for (let z = -10; z <= 6; z += 0.1) {
    for (const x of [30, 50]) assert.ok(blocked(s, x, z));
    if (z > -9.5 && z < 5.5)
      for (const x of [30.7, 49.3, 34, 46]) assert.ok(!blocked(s, x, z));
  }
  for (const x of banks) assert.ok(blocked(s, x, -4));
  assert.equal(floorAt({ x: 40, z: -8 }), "metal");
});
test("gate motion advances during untimed practice and survives snapshots", () => {
  const s = start([0, 1]);
  const p = s.players[1];
  Object.assign(p, { x: 40, z: -3.05, yaw: 0, pitch: -0.26 });
  s.found = [0, 1, 2];
  assert.equal(opening(s), 0);
  action(s, p)[1]();
  for (let i = 0; i < 35 && !s.sent; i++) resolve(s, 0.04);
  assert.ok(s.sent);
  for (let i = 1; i <= 14; i++) {
    const prev = opening(s);
    s.time = 900;
    resolve(s, 0.1);
    assert.ok(opening(structuredClone(s)) > prev);
  }
  assert.equal(opening(s), 1);
});
for (const d of [-1, 1])
  test("two clear approaches and locked threshold " + d, () => {
    const s = start([0, 1]);
    for (let z = 12; z < 17.6; z += 0.05)
      for (const x of [2.08, 4]) assert.ok(!blocked(s, d * x, z));
    for (const p of s.players)
      Object.assign(p, { x: d * 4, z: 18.5, yaw: Math.PI });
    assert.notEqual(action(s, s.players[1])?.[0], "Escape");
    s.sent = true;
    assert.notEqual(action(s, s.players[0])?.[0], "Escape");
    assert.equal(action(s, s.players[1])[0], "Escape");
    assert.ok(blocked(s, d * 4, 19.5));
  });
