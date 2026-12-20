import test from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import { lamp, canTake } from "../shared/battery.js";
import { cells } from "../shared/placements.js";
import { blocked } from "../shared/world.js";
test("light drains only while requested and switches off at empty", () => {
  const p = { battery: 100 };
  lamp(p, false, 45);
  assert.equal(p.battery, 100);
  lamp(p, true, 90);
  assert.equal(p.battery, 50);
  lamp(p, true, 91);
  assert.equal(p.battery, 0);
  assert.equal(p.light, false);
});
test("all four spare cells have a clear approach and a single owner at grip", () => {
  for (const c of cells) {
    const s = start([1, 2, 3]),
      [, p, q] = s.players;
    const pose = {
      x: c.x + 1.11 * Math.sin(c.yaw),
      z: c.z + 1.11 * Math.cos(c.yaw),
      yaw: c.yaw,
      battery: 13,
    };
    Object.assign(p, pose);
    Object.assign(q, pose);
    assert.ok(!blocked(s, p.x, p.z), c.id);
    assert.ok(canTake(s, p, c), c.id);
    assert.equal(action(s, p)?.[0], "Take battery", c.id);
    action(s, p)[1]();
    resolve(s, 0.3);
    assert.equal(p.battery, 13);
    assert.notEqual(action(s, q)?.[0], "Take battery");
    resolve(s, 0.04);
    assert.deepEqual(s.taken, [c.id]);
    assert.equal(p.battery, 73);
    resolve(s, 1);
    assert.equal(p.battery, 73);
  }
});
test("turning away cancels a cell pickup, and a record behind the player is not claimed", () => {
  const s = start([1, 2]),
    p = s.players[1];
  Object.assign(p, { x: 2.24, z: 0.12, yaw: -Math.PI / 2, battery: 25 });
  action(s, p)[1]();
  p.yaw = Math.PI / 2;
  resolve(s, 0.45);
  assert.deepEqual(s.taken, []);
  assert.equal(p.battery, 25);
  Object.assign(p, { x: -11, z: 3.47, yaw: Math.PI });
  assert.notEqual(action(s, p)?.[0], "Collect record");
});
import { mixTargets, synth, lengths } from "../src/engine/ambience.js";
test("breathing follows effort, covers dampen the pulse and concealment suppresses chase music", () => {
  const s = start([1, 2]),
    [h, p] = s.players;
  Object.assign(p, { x: 3, z: 5 });
  Object.assign(h, { x: 5, z: 5, motion: "Sprint" });
  const wall = mixTargets(s, p);
  s.open[3] = true;
  const direct = mixTargets(s, p);
  assert.ok(direct.pulse > wall.pulse && direct.score > 0 && !wall.score);
  p.energy = 5;
  assert.ok(mixTargets(s, p).breath > direct.breath);
  p.hidden = 0;
  assert.equal(mixTargets(s, p).score, 0);
  assert.equal(mixTargets(s, h).pulse, 0);
  p.caught = true;
  assert.equal(mixTargets(s, p).pulse, 0);
});
test("all synthesized layers have nonzero energy, finite samples and headroom", () => {
  for (const id of Object.keys(lengths)) {
    const data = synth(id);
    const max = data.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
    assert.ok(max > 0.03 && max <= 1, id + " " + max);
  }
});
import { chaseState } from "../shared/chase.js";
import { pursuit } from "../shared/pursuit.js";
import { move } from "../shared/movement.js";
test("pursuit remembers a lost target briefly without following through an opaque desk", () => {
  const s = chaseState(),
    [h, p] = s.players;
  Object.assign(h, { x: 0, z: -5.37 });
  Object.assign(p, { x: 0.35, z: -4.2, motion: "Walk" });
  pursuit(s, h, p, 0.02);
  const last = { ...s.trial.lastKnown };
  Object.assign(p, { x: 0.1, z: -8.4 });
  pursuit(s, h, p, 0.1);
  assert.deepEqual(s.trial.lastKnown, last);
  pursuit(s, h, p, 1.6);
  assert.equal(s.trial.memory, 0);
});
test("a tired pursuer detours around the occupied desk landing without crossing it", () => {
  const s = chaseState(),
    [h, p] = s.players;
  Object.assign(h, { x: 0, z: -5.21, tired: true, energy: 4 });
  Object.assign(p, { x: 0, z: -7.52, motion: "Sprint" });
  let wide = false;
  for (let i = 0; i < 180; i++) {
    const k = pursuit(s, h, p, 0.02);
    move(s, h, k, 0.02);
    if (Math.abs(h.x) > 2.1) wide = true;
    assert.ok(!blocked(s, h.x, h.z) && !h.vault);
    if (h.z < -7.3) break;
  }
  assert.ok(wide && h.z < -7.3, JSON.stringify(h));
});
