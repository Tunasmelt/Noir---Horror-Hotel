import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { gait } from "../shared/gait.js";
import { spend, recover } from "../shared/stamina.js";
import { flashlight } from "../src/engine/flashlight.js";
import { exertion, armEffort } from "../src/engine/exertion.js";

function fixture(hz = 60) {
  const p = { id: 1, x: 0, z: 5, energy: 100, stride: 0, light: true,
    motion: "Sprint", boost: 1, battery: 100 };
  const step = gait(), exert = exertion(), aim = flashlight(), dt = 1 / hz;
  function frame(reduced = false, inspecting = false) {
    const pose = step(p, dt, reduced);
    exert(p, pose, dt, reduced, inspecting);
    pose.beam = aim(p, 0, 0, dt, pose, reduced);
    return pose;
  }
  return { p, frame, dt };
}

test("opposite arm travel locks to stride and settles after braking", () => {
  for (const hz of [30, 60, 120]) {
    const { p, frame } = fixture(hz);
    for (const stride of [0.5, 1.5]) {
      p.stride = stride;
      let pose;
      for (let i = 0; i < hz; i++) pose = frame();
      const left = new Group(), right = new Group();
      armEffort(left, right, pose);
      assert.ok(left.position.z * right.position.z < 0);
      assert.equal(Math.sign(left.position.z), stride === 0.5 ? 1 : -1);
      assert.ok(Math.abs(pose.pump) > 0.85);
    }
    Object.assign(p, { motion: "Idle", boost: 0 });
    for (let i = 0; i < hz / 2; i++) frame();
    assert.ok(Math.abs(frame().pump) < 0.0001);
  }
});

test("winded breathing survives a stop, then settles without operating the switch", () => {
  const { p, frame, dt } = fixture();
  for (let i = 0; i < 300; i++) {
    spend(p, 20 * dt);
    p.stride += 4.4 * dt;
    frame();
  }
  assert.ok(p.tired);
  p.motion = "Idle";
  const heights = [];
  for (let i = 0; i < 600; i++) {
    recover(p, dt);
    const pose = frame();
    if (i < 120) heights.push(pose.breath);
    assert.ok(pose.beam.on && !pose.beam.press);
    assert.ok(Math.abs(pose.beam.y) < 0.08);
    if (i === 120) assert.ok(p.tired && pose.fatigue > 0.98);
  }
  assert.ok(Math.max(...heights) - Math.min(...heights) > 1.8);
  assert.ok(!p.tired && frame().fatigue < 0.001);
});

test("reduced motion and committed actions release the arm layer immediately", () => {
  for (const flag of ["gesture", "vault", "out", "hidden", "caught", "cover",
    "camera", "injured", "low", "reduced", "inspect"]) {
    const { p, frame } = fixture();
    p.stride = 0.5;
    p.energy = 12;
    for (let i = 0; i < 60; i++) frame();
    p[flag] = flag === "hidden" ? 0 : true;
    const pose = frame(flag === "reduced", flag === "inspect");
    assert.deepEqual([pose.fatigue, pose.breath, pose.pump, pose.armRaise], [0, 0, 0, 0]);
    if (flag === "reduced") assert.ok(!pose.beam.x && !pose.beam.y);
  }
});

test("changing the viewed investigator discards previous exhaustion", () => {
  const { p, frame } = fixture();
  p.energy = 0;
  for (let i = 0; i < 60; i++) frame();
  Object.assign(p, { id: 2, energy: 100, motion: "Idle", boost: 0 });
  assert.equal(frame().fatigue, 0);
});

test("wall tuck suppresses additional lamp swing without freezing the free arm", () => {
  const left = new Group(), right = new Group(), aim = flashlight();
  const p = { id: 1, light: true, battery: 100 };
  const pose = { pump: 1, fatigue: 1, breath: -1, tuck: 1, bob: 0, sway: 0 };
  armEffort(left, right, pose);
  assert.ok(left.position.z > 0.05);
  assert.equal(right.position.length(), 0);
  assert.ok(Math.abs(right.rotation.z) < 1e-8);
  const beam = aim(p, 0, 0, 0.04, pose);
  assert.equal(beam.x, 0);
  assert.equal(beam.y, 0);
});
