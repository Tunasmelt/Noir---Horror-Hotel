import test from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import { aimPoint } from "../shared/props.js";
import { gesture } from "../shared/gestures.js";
import { receiverHome } from "../shared/stations.js";
function desk() {
  const s = start([0, 1, 2]),
    [, p, q] = s.players;
  for (const a of [p, q])
    Object.assign(a, { x: 1.3, z: -5.2, yaw: 0, pitch: -0.2 });
  return { s, p, q };
}
test("one handset follows the closed grip and shares its clue only after pickup", () => {
  const { s, p, q } = desk();
  assert.equal(action(s, p)[0], "Check telephone");
  action(s, p)[1]();
  assert.equal(action(s, q), undefined);
  resolve(s, 0.28);
  assert.ok(!p.note);
  assert.equal(gesture(p).grip, 1);
  assert.equal(aimPoint(s, p).x, receiverHome.x);
  resolve(s, 0.53);
  assert.match(p.note, /courtyard/);
  assert.ok(aimPoint(s, p).z > receiverHome.z + 0.45);
  assert.ok(!q.note);
  resolve(s, 1.55);
  assert.ok(Math.abs(aimPoint(s, p).x - receiverHome.x) < 0.001);
  resolve(s, 0.3);
  assert.equal(action(s, q)[0], p.caught ? "Rescue" : "Check telephone");
});
test("leaving the desk or losing control frees the receiver without a clue", () => {
  for (const flag of [
    { z: -3 },
    { yaw: Math.PI },
    { caught: true },
    { vault: {} },
    { hidden: 0 },
    { camera: true },
    { out: true },
  ]) {
    const { s, p, q } = desk();
    action(s, p)[1]();
    Object.assign(p, flag);
    resolve(s, 0.47);
    assert.ok(!p.note && !p.gesture);
    assert.equal(action(s, q)[0], p.caught ? "Rescue" : "Check telephone");
  }
});
import { leverPosition, travel } from "../shared/stations.js";
test("power follows the lever, releasing before its detent cancels the cut", () => {
  const s = start([0, 1, 2]),
    [h, p] = s.players;
  Object.assign(h, { x: -40, z: -2.5, yaw: 0 });
  action(s, h)[1]();
  resolve(s, 0.35);
  assert.ok(!s.dark && Math.abs(leverPosition(s)) < 0.25);
  h.yaw = Math.PI;
  resolve(s, 0.16);
  assert.ok(!s.dark && !h.gesture);
  h.yaw = 0;
  action(s, h)[1]();
  resolve(s, 0.46);
  assert.equal(s.dark, 40);
  Object.assign(p, { x: -40, z: -2.5, yaw: 0 });
  action(s, p)[1]();
  resolve(s, 0.28);
  assert.ok(s.dark);
  resolve(s, 0.18);
  assert.equal(s.dark, 0);
});
test("the radio requires three records through contact and accepts one transmission", () => {
  const s = start([0, 1, 2]),
    [, p, q] = s.players;
  for (const a of [p, q]) Object.assign(a, { x: 40, z: -3.05, yaw: 0 });
  assert.equal(action(s, p), undefined);
  s.found = [0, 1, 2];
  action(s, p)[1]();
  resolve(s, 0.25);
  assert.ok(!s.sent);
  s.found.pop();
  resolve(s, 0.08);
  assert.ok(!s.sent && !p.gesture);
  s.found.push(2);
  action(s, p)[1]();
  action(s, q)[1]();
  resolve(s, 0.34);
  assert.ok(s.sent && p.gesture.committed && !q.gesture);
  assert.equal(travel(p.gesture), 1);
});
test("CCTV releases the hand before entry, loss of power cancels the view", () => {
  const s = start([0, 1, 2]),
    [, p] = s.players;
  Object.assign(p, { x: 10.84, z: -6.42, yaw: 0 });
  s.found = [2];
  action(s, p)[1]();
  resolve(s, 0.33);
  assert.ok(!p.camera);
  s.dark = 5;
  resolve(s, 0.3);
  assert.ok(!p.camera && p.note === "No power");
});
test("call the lift once, then transfer at the end of the press", () => {
  const s = start([0, 1]),
    [, p] = s.players;
  Object.assign(p, { x: 2.77, z: -8.23, yaw: 0 });
  action(s, p)[1]();
  resolve(s, 0.35);
  assert.equal(p.x, 2.77);
  assert.equal(action(s, p), undefined);
  resolve(s, 0.25);
  assert.equal(p.x, 40);
  assert.equal(aimPoint(s, p), undefined);
  resolve(s, 0.25);
  assert.equal(p.z, 4.1);
});
import { sounds } from "../src/engine/noises.js";
import { sample } from "../src/engine/sound.js";
test("handset sounds are positional and the line tone stays with the listener", () => {
  const { s, p, q } = desk(),
    listeners = [p, q].map(() => sounds()),
    received = [[], []];
  action(s, p)[1]();
  for (const t of [0.36, 0.48, 1.52]) {
    resolve(s, t);
    for (let i = 0; i < 2; i++)
      for (let repeat = 0; repeat < 2; repeat++)
        listeners[i](s, [p, q][i], 0, (c) => received[i].push(c.finish));
  }
  assert.deepEqual(received, [
    ["handset", "dial", "handset"],
    ["handset", "handset"],
  ]);
  for (const k of ["relay", "carrier", "chime", "dial", "handset"]) {
    const a = sample(
      {
        sampleRate: 24000,
        createBuffer: (_, n) => {
          const buf = new Float32Array(n);
          return { getChannelData: () => buf };
        },
      },
      k,
    ).getChannelData();
    assert.ok(
      a.some((x) => x > 0.08) &&
        a.every((x) => Number.isFinite(x) && Math.abs(x) < 1),
    );
  }
});
import { conceal } from "../shared/conceal.js";
import { hiding } from "../shared/world.js";
test("wardrobe hand releases before the turn, the eye ends behind a slatted door", () => {
  for (const i of [0, 2]) {
    const s = start([0, 1]),
      p = s.players[1],
      spot = hiding[i],
      look = conceal();
    Object.assign(p, { x: spot.x, z: spot.z + 0.94, yaw: 0 });
    action(s, p)[1]();
    resolve(s, 0.15);
    assert.equal(gesture(p).grip, 1);
    assert.equal(look(p, 0, 0, 0.15).yaw, 0);
    resolve(s, 0.15);
    assert.equal(gesture(p).reach, 0);
    resolve(s,.7)
    const finish = look(p, 0, 0, 0.7);
    assert.ok(
      finish.z < spot.z - 0.3 &&
        finish.z > spot.z - 1 &&
        finish.x < spot.x - 0.2,
    );
    assert.equal(Math.abs(finish.yaw), Math.PI);
    assert.deepEqual(look(p, 0, 0, 0.02, true), finish);
  }
});
