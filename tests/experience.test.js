import test from "node:test";
import assert from "node:assert/strict";
import { flashlight, lit } from "../src/engine/flashlight.js";
test("beam follows fast turns, recenters and synchronizes with thumb", () => {
  const f = flashlight(),
    p = { light: false },
    pose = { sway: 0, bob: 0 };
  const aim = (a, reduce = false) => f(p, a, 0, 0.05, pose, reduce);
  assert.equal(aim(0).power, 0);
  p.light = true;
  assert.ok(aim(0).press > 0);
  assert.ok(aim(0.3).x > 0);
  for (let i = 0; i < 20; i++) aim(0.3);
  const steady = aim(0.3);
  assert.ok(steady.x < 0.00001 && steady.power > 48.9 && steady.press < 0.001);
  assert.equal(aim(0.6, true).x, 0);
  for (const state of [
    { hidden: 0 },
    { camera: true },
    { caught: true },
    { out: true },
  ])
    assert.equal(lit({ ...p, ...state }), false);
});
import { move } from "../shared/movement.js";
import { start } from "../shared/match.js";
import { gait } from "../shared/gait.js";
test("distance-based gait is frame-rate independent and stops against a wall", () => {
  const travel = (hz) => {
    const s = start([1, 2]),
      p = s.players[1],
      g = gait();
    Object.assign(p, { x: 0, z: 4 });
    const k = { x: 0, z: -1, yaw: 0, run: true };
    for (let i = 0; i < hz; i++) {
      move(s, p, k, 1 / hz);
      g(p, 1 / hz);
    }
    const stride = p.stride;
    assert.ok(g(p, 0.04).run > 0.99);
    assert.equal(g(p, 0.04, true).run, 0);
    for (let i = 0; i < 2 * hz; i++) move(s, p, k, 1 / hz);
    const wall = p.stride;
    move(s, p, k, 1 / hz);
    assert.equal(p.stride, wall);
    assert.equal(p.motion, "Idle");
    return stride;
  };
  assert.ok(Math.abs(travel(30) - travel(120)) < 1e-6);
});
import { footfalls, stepMix, sample } from "../src/engine/sound.js";
test("footsteps fire once per stride and pan, muffle and stop at cover", () => {
  const s = start([1, 2]),
    [ear, q] = s.players;
  Object.assign(ear, { x: 3, z: 5 });
  Object.assign(q, { x: 5, z: 5, motion: "Walk" });
  const closed = stepMix(s, ear, q, 0);
  s.open[3] = true;
  const open = stepMix(s, ear, q, 0);
  assert.ok(
    open.pan > 0.99 &&
      open.volume > closed.volume &&
      open.cutoff > closed.cutoff,
  );
  assert.ok(stepMix(s, ear, q, Math.PI).pan < -0.99);
  const step = footfalls();
  let count = 0;
  for (const stride of [0, 0.9, 1, 1.4, 1.9, 2]) {
    q.stride = stride;
    step(s, ear, 0, () => count++);
  }
  assert.equal(count, 2);
  q.hidden = 0;
  assert.equal(stepMix(s, ear, q, 0), undefined);
});
test("synthesized footfalls produce five distinct finite audio samples", () => {
  const ctx = {
    sampleRate: 44100,
    createBuffer(_, n) {
      const a = new Float32Array(n);
      return { getChannelData: () => a };
    },
  };
  const peaks = ["tile", "wood", "carpet", "stone", "metal"].map((name) =>
    Math.max(...sample(ctx, name).getChannelData(0)),
  );
  assert.equal(new Set(peaks).size, 5);
  assert.ok(peaks.every((x) => x > 0 && x < 1.3));
});
import { blendClips } from "../src/engine/blend.js";
import { AnimationMixer, AnimationClip, Group } from "three";
test("rapid walk-sprint reversals preserve stride and normalized weights", () => {
  const mixer = new AnimationMixer(new Group());
  const actions = Object.fromEntries(
    ["Idle", "Walk", "Sprint"].map((name, i) => [
      name,
      mixer.clipAction(new AnimationClip(name, 1 + i, [])),
    ]),
  );
  const blend = blendClips(actions);
  for (const mode of ["Idle", "Walk", "Sprint", "Walk", "Sprint"]) {
    blend(mode, 0.04, 1.5);
    mixer.update(0.04);
    const sum = Object.values(actions)
      .filter((a) => a.isScheduled())
      .reduce((v, a) => v + a.getEffectiveWeight(), 0);
    assert.ok(Math.abs(sum - 1) < 0.001);
  }
  assert.equal(actions.Walk.time / 2, 0.75);
  assert.equal(actions.Sprint.time / 3, 0.75);
});
import { prediction } from "../shared/prediction.js";
test("pending inputs predict movement for at most 160 ms without changing authority", () => {
  const sim = prediction(),
    s = start([1, 2]),
    p = s.players[1];
  const before = structuredClone(p);
  for (let i = 0; i < 10; i++) sim.record({ x: 0, z: -1, yaw: 0 });
  assert.ok(Math.abs(sim.read(s, p, 0).z - p.z + 0.16 * 3.3) < 1e-8);
  assert.deepEqual(p, before);
  assert.ok(Math.abs(sim.read(s, p, 9).z - p.z + 0.04 * 3.3) < 1e-8);
  assert.equal(sim.read(s, p, 10), p);
  sim.record({ x: 0, z: -1, yaw: 0 });
  p.hidden = 0;
  assert.equal(sim.read(s, p, 10), p);
});
