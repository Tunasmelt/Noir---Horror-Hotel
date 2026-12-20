import test from "node:test";
import assert from "node:assert/strict";
import { AnimationMixer, Group, AnimationClip } from "three";
import { blendClips } from "../src/engine/blend.js";
import { gait } from "../shared/gait.js";
test("a half-speed run blends both planted phases, a brake settles to idle", () => {
  const mixer = new AnimationMixer(new Group()),
    actions = Object.fromEntries(
      ["Idle", "Walk", "Sprint"].map((name, i) => [
        name,
        mixer.clipAction(new AnimationClip(name, 1 + i, [])),
      ]),
    );
  const step = blendClips(actions);
  step("Sprint", 0.04, 1.4, 0.5);
  assert.equal(actions.Sprint.getEffectiveWeight(), 0.5);
  assert.equal(actions.Walk.getEffectiveWeight(), 0.5);
  assert.ok(Math.abs(actions.Sprint.time / 3 - actions.Walk.time / 2) < 1e-6);
  step("Walk", 0.04, 1.45, 0.72);
  assert.ok(actions.Sprint.getEffectiveWeight() > 0.5);
  for (let i = 0; i < 60; i++) step("Idle", 1 / 60, 1.45, 0);
  assert.ok(actions.Idle.getEffectiveWeight() > 0.9999);
});
test("stop impulse settles at 30 and 60 Hz and cancels under reduced motion or vault", () => {
  for (const hz of [30, 60]) {
    const step = gait(),
      p = { motion: "Sprint", boost: 1, stride: 4 };
    for (let i = 0; i < hz; i++) step(p, 1 / hz);
    p.motion = "Idle";
    p.boost = 0;
    let peak = 0;
    for (let i = 0; i < hz; i++) peak = Math.max(peak, step(p, 1 / hz).brake);
    assert.ok(peak > 0.3 && peak <= 1);
    assert.ok(step(p, 1 / hz).brake < 0.001);
    p.motion = "Sprint";
    p.boost = 1;
    for (let i = 0; i < hz; i++) step(p, 1 / hz);
    assert.equal(step({ motion: "Idle", vault: {} }, 1 / hz).brake, 0);
    assert.equal(step(p, 1 / hz, true).brake, 0);
  }
});
import { snapshots } from "../shared/snapshots.js";
test("remote speed and foot phase interpolate on the same clock", () => {
  const h = snapshots(0),
    frame = (boost) => ({
      time: 30 - boost,
      players: [{ id: 1, x: 0, z: 2, stride: boost * 2, boost, yaw: 0 }],
    });
  h.push(frame(0), 0);
  h.push(frame(1), 100);
  const p = h.read(50, frame(1), 2).players[0];
  assert.equal(p.boost, 0.5);
  assert.equal(p.stride, 1);
});
