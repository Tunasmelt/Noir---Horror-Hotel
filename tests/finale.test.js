import assert from "node:assert/strict";
import test from "node:test";
import { start, resolve, action } from "../shared/match.js";
import { captureState, partner } from "../shared/partner.js";
for (const n of [5, 6]) {
  test(n + " seats, rescued runner can stand, then be captured again", () => {
    const s = start(Array.from({ length: n }, (_, i) => i));
    const [h, p, helper] = s.players;
    Object.assign(h, { x: 4, z: 15, yaw: Math.PI });
    Object.assign(p, { x: 4, z: 16 });
    Object.assign(helper, { x: 4, z: 17, yaw: 0 });
    captureState(p, true);
    action(s, helper)[1]();
    for (let i = 0; i < 10; i++) resolve(s, 0.04);
    assert.equal(p.caught, false);
    for (let i = 0; i < 25; i++) {
      assert.notEqual(partner(s, h), p);
      resolve(s, 0.04);
    }
    assert.equal(partner(s, h), p);
    assert.ok(p.injured > 18);
    action(s, h)[1]();
    for (let i = 0; i < 8; i++) resolve(s, 0.04);
    assert.equal(p.caught, true);
  });
}
for (const x of [-4, 4])
  test("aim selects exit or rescue at " + x, () => {
    const s = start([0, 1, 2]);
    const [, p, q] = s.players;
    Object.assign(p, { x, z: 18, yaw: Math.PI });
    Object.assign(q, { x: x + 0.8, z: 18.55, caught: true });
    assert.equal(action(s, p)[0], "Rescue");
    s.sent = true;
    assert.equal(action(s, p)[0], "Escape");
    p.yaw = Math.atan2(-0.8, -0.55);
    assert.equal(action(s, p)[0], "Rescue");
  });
import { objective } from "../src/objective.js";
test("objective changes with records, lifts and both approaches", () => {
  const s = start([0, 1]);
  const [h, p] = s.players;
  const read = (x, z) => objective(s, Object.assign(p, { x, z }));
  assert.match(read(-8, -5), /file here/);
  s.found = [0];
  assert.match(read(-8, -5), /File taken/);
  s.found = [0, 1, 2];
  assert.match(read(0, -5), /Right lift/);
  assert.match(read(40, 2), /radio/);
  s.sent = true;
  assert.match(read(40, 2), /Return lift/);
  assert.match(read(-40, -10), /Return lift/);
  assert.match(read(4, 18), /East exit/);
  assert.match(read(-4, 18), /West exit/);
  assert.match(objective(s, h), /Guard/);
});
