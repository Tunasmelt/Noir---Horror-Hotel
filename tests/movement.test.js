import test from "node:test";
import assert from "node:assert/strict";
import { gait } from "../shared/gait.js";
test("walking changes the camera smoothly, sprint is stronger, idle settles and reduced motion is stable", () => {
  const step = gait(),
    p = { motion: "Walk" };
  function sample(mode) {
    p.motion = mode;
    return Array.from({ length: 120 }, () => step(p, 1 / 60));
  }
  const strength = (mode) => Math.max(...sample(mode).map((x) => x.bob));
  assert.ok(strength("Sprint") > strength("Walk"));
  assert.ok(Math.abs(sample("Idle").at(-1).bob) < 0.001);
  p.low = true;
  const h = sample("Sneak");
  assert.ok(h[0].height > 1.2 && h.at(-1).height < 1.05);
  assert.equal(step(p, 0.04, true).height, 1);
});
import { lean } from "../shared/lean.js";
import { start, action, resolve } from "../shared/match.js";
import { move } from "../shared/movement.js";
test("lean respects facing, walls, closed doors, and hiding", () => {
  const s = start([1, 2]),
    p = s.players[1];
  p.x = 3.5;
  p.z = 5;
  assert.ok(lean(s, p, 0, 1).x < 0.24);
  s.open[3] = true;
  assert.ok(lean(s, p, 0, 1).x > 0.44);
  assert.ok(lean(s, p, Math.PI / 2, 1).z < -0.44);
  p.z = 2;
  assert.ok(lean(s, p, 0, 1).x < 0.24);
  assert.equal(p.x, 3.5);
  p.hidden = 0;
  assert.equal(lean(s, p, 0, 1).x, 0);
});
import { arc, landing } from "../shared/vault.js";
import { blocked } from "../shared/world.js";
test("vault paths, stamina, direction, obstruction and completed landing", () => {
  for (const [x, z] of [
    [0, -5.5],
    [9.75, 6.9],
  ]) {
    const s = start([1, 2]),
      p = s.players[1];
    Object.assign(p, { x, z, yaw: Math.PI });
    assert.equal(landing(s, p), undefined);
    p.yaw = 0;
    s.players[0].x = -2;
    const end = landing(s, p);
    assert.ok(end < z);
    const h = s.players[0];
    Object.assign(h, { x, z: end });
    assert.equal(landing(s, p), undefined);
    h.x = -2;
    const k = { x: 0, z: 0, yaw: 0, vault: true };
    move(s, p, k, 0.37);
    assert.ok(arc(p) > 0.99);
    assert.equal(action(s, p), undefined);
    move(s, p, k, 0.37);
    assert.equal(p.energy, 78);
    assert.equal(p.z, end);
    assert.ok(!blocked(s, x, end));
    p.energy = 5;
    p.yaw = Math.PI;
    assert.equal(landing(s, p), undefined);
  }
});
import { conceal } from "../shared/conceal.js";
import { hiding } from "../shared/world.js";
test("wardrobe entry and bed slide reverse cleanly, never slide under mattress while upright", () => {
  for (const [i, h] of hiding.entries()) {
    const view = conceal(),
      p = { ...h, hidden: i };
    let c;
    for (let j = 0; j < 50; j++) {
      c = view(p, 0, 0, 0.02);
      if (c.bed && c.slide > 0) assert.equal(c.lower, 1);
    }
    assert.equal(c.mix, 1);
    assert.equal(c.bed, h.name === "bed");
    delete p.hidden;
    assert.ok(view(p, 0, 0, 0.05).mix < 1);
    for (let j = 0; j < 11; j++) c = view(p, 0, 0, 0.05);
    assert.equal(c, undefined);
  }
});
import { crawlPose } from "../shared/injury.js";
test("rescue gives 20s limp, blocks sprint and vault, permits crawling, recovers", () => {
  const s = start([1, 2, 3]),
    [, p, q] = s.players;
  p.caught = true;
  q.yaw = Math.PI / 2;
  action(s, q)[1]();
  resolve(s, 0.4);
  assert.equal(p.injured, 20);
  assert.equal(landing(s, { ...p, x: 9.75, z: 6.9, yaw: 0 }), undefined);
  const k = { yaw: 0, x: 0, z: -1, run: true };
  move(s, p, k, 0.1);
  assert.equal(p.motion, "Limp");
  assert.equal(p.energy, 100);
  move(s, p, { ...k, low: true }, 0.1);
  assert.equal(p.motion, "Crawl");
  const f = crawlPose(1, true);
  assert.ok(f.limbs[0].arm !== f.limbs[1].arm);
  move(s, p, { ...k, low: true, z: 0 }, 0.1);
  assert.equal(p.motion, "Prone");
  resolve(s, 20);
  move(s, p, k, 0.1);
  assert.equal(p.motion, "Sprint");
});
import { snapshots } from "../shared/snapshots.js";
test("85ms interpolation preserves local authority, wraps angles, skips lifts, hiding and disconnects", () => {
  const buf = snapshots(),
    a = start([1, 2]),
    b = structuredClone(a);
  a.players[1].yaw = 3.1;
  b.players[1].yaw = -3.1;
  b.players[1].x += 0.2;
  b.time -= 0.04;
  buf.push(a, 0);
  buf.push(b, 40);
  const view = buf.read(105, b, 1);
  assert.equal(view.players[0], b.players[0]);
  assert.ok(Math.abs(view.players[1].x - a.players[1].x - 0.1) < 0.0001);
  assert.ok(Math.abs(view.players[1].yaw - Math.PI) < 0.001);
  const c = structuredClone(b);
  c.players[1].x = 40;
  assert.equal(buf.read(105, c, 1).players[1].x, 40);
  b.players[1].hidden = 0;
  assert.equal(buf.read(105, b, 1).players[1], b.players[1]);
  buf.push(null, 110);
  assert.equal(buf.read(111, c, 1), c);
});
import { gesture, tickGesture } from "../shared/gestures.js";
test("context gestures distinguish push, pull, pickup and rescue, then expire", () => {
  const s = start([1, 2, 3]),
    [, p, q] = s.players;
  Object.assign(p, { x: -3, z: 5 });
  action(s, p)[1]();
  tickGesture(p, 0.24);
  assert.ok(gesture(p).twist > 0);
  action(s, p)[1]();
  tickGesture(p, 0.27);
  assert.ok(gesture(p).twist < 0);
  Object.assign(p, { x: -11, z: 3 });
  action(s, p)[1]();
  assert.equal(p.gesture.kind, "collect");
  resolve(s, 0.85);
  Object.assign(q, { x: -10, z: 3, caught: true });
  p.yaw = -Math.PI / 2;
  action(s, p)[1]();
  resolve(s, 0.425);
  assert.ok(gesture(p).support > 0.99);
  resolve(s, 0.6);
  assert.equal(gesture(p).reach, 0);
});
