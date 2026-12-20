import { test } from "node:test";
import assert from "node:assert/strict";
import { action, resolve, start } from "../shared/match.js";
import { aimPoint, fixtureFraction } from "../shared/props.js";
import { blocked } from "../shared/world.js";
const shots = [
  ["drawer1", -11.46, 3.84, 0, "Search drawers"],
  ["drawer0", -11.46, -6.16, 0, "Search drawers"],
  ["pantry", 11.1, 7.71, -Math.PI / 2, "Open cupboard"],
];
for (const [id, x, z, yaw, label] of shots)
  test(id + " opens at contact, moves the grip and closes itself", () => {
    const s = start([0, 1, 2]),
      [, p, q] = s.players;
    for (const a of [p, q]) Object.assign(a, { x, z, yaw });
    assert.ok(!blocked(s, x, z));
    assert.equal(action(s, p)[0], label);
    action(s, p)[1]();
    const from = aimPoint(s, p);
    resolve(s, 0.15);
    assert.equal(fixtureFraction(s, id), 0);
    resolve(s, 0.26);
    const target = aimPoint(s, p);
    assert.ok(fixtureFraction(s, id) > 0 && target.z > from.z);
    assert.notEqual(action(s, q)?.[0], label);
    resolve(s, 0.6);
    assert.equal(fixtureFraction(s, id), 1);
    if (id.startsWith("drawer")) assert.match(p.note, /lift/);
    resolve(s, 7);
    assert.equal(fixtureFraction(s, id), 0);
  });
test("departure and capture before contact leave the drawer closed", () => {
  for (const cancel of [
    { caught: true },
    { x: 0 },
    { yaw: Math.PI },
    { vault: {} },
  ]) {
    const s = start([0, 1]),
      p = s.players[1];
    Object.assign(p, { x: -11.46, z: 3.84, yaw: 0 });
    action(s, p)[1]();
    Object.assign(p, cancel);
    resolve(s, 0.38);
    assert.ok(!s.fixtures?.drawer1 && !p.note);
  }
});
test("wardrobe slides for entry, returns closed, then opens on exit", () => {
  const s = start([0, 1]),
    p = s.players[1];
  Object.assign(p, { x: -5.47, z: 2.36, yaw: 0 });
  action(s, p)[1]();
  resolve(s, 0.34);
  assert.equal(fixtureFraction(s, "ward2"), 1);
  resolve(s, 0.62);
  assert.equal(fixtureFraction(s, "ward2"), 0);
  assert.equal(p.hidden, 2);
  action(s, p)[1]();
  resolve(s, 0.34);
  assert.equal(fixtureFraction(s, "ward2"), 1);
});
