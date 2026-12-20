import { test } from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import { lit } from "../shared/battery.js";
function lane() {
  const s = start([0, 1, 2, 3]),
    [h, p, q, r] = s.players;
  for (const [who, x, z] of [
    [h, 0, 6],
    [p, 0, 4.88],
    [q, -0.55, 5.97],
    [r, 0.55, 5.97],
  ])
    Object.assign(who, { x, z, yaw: 0 });
  return { s, h, p, q, r };
}
test("capture and rescue require contact, reserve one partner and recover once", () => {
  const { s, h, p, q, r } = lane();
  action(s, h)[1]();
  assert.equal(action(s, h), undefined);
  resolve(s, 0.28);
  assert.ok(!p.caught && !lit(h));
  resolve(s, 0.04);
  assert.ok(p.caught && !lit(p));
  resolve(s, 0.54);
  action(s, q)[1]();
  assert.equal(action(s, r), undefined);
  resolve(s, 0.36);
  assert.ok(p.caught);
  resolve(s, 0.04);
  assert.ok(!p.caught && p.injured === 20);
  resolve(s, 0.36);
  assert.ok(p.injured < 20);
});
test("through-door, out-of-reach, turn, vault, hide and interrupted rescue fail before contact", () => {
  for (const change of [
    ({ p }) => (p.z = 3),
    ({ h }) => (h.yaw = Math.PI),
    ({ p }) => (p.vault = {}),
    ({ p }) => (p.hidden = 0),
    ({ h }) => (h.caught = true),
    ({ h, p }) => {
      Object.assign(h, { x: -3.3, z: 5, yaw: 1.57 });
      Object.assign(p, { x: -4.7, z: 5 });
    },
  ]) {
    const a = lane();
    action(a.s, a.h)[1]();
    resolve(a.s, 0.16);
    change(a);
    resolve(a.s, 0.18);
    assert.ok(!a.p.caught && !a.h.gesture);
  }
  const { s, p, q } = lane();
  p.caught = true;
  action(s, q)[1]();
  q.caught = true;
  resolve(s, 0.45);
  assert.ok(p.caught && !q.gesture);
});
test("target choice favours the person in view even when another is nearer behind", () => {
  const { s, h, p, q } = lane();
  q.z = 6.3;
  action(s, h)[1]();
  assert.equal(h.gesture.partner, p.id);
});
