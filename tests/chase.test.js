import test from "node:test";
import assert from "node:assert/strict";
import { start, resolve, action } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { prediction } from "../shared/prediction.js";

const forward = { x: 0, z: -1, run: true, yaw: 0 };
function lane() {
  const s = start([1, 2]);
  const p = s.players[1];
  Object.assign(p, { x: 0, z: 8 });
  return { s, p };
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + " vs " + b);
test("sprint reaches top speed in 320 ms and eases back to walking", () => {
  for (const hz of [25, 30, 60, 120]) {
    const { s, p } = lane();
    for (let i = 0; i < hz; i++) {
      move(s, p, forward, 1 / hz);
      near(p.boost, Math.min(1, (i + 1) / hz / 0.32));
    }
    near(8 - p.z, 5.7 - 2.4 * 0.16);
    const z = p.z;
    for (let i = 0; i < hz; i++) move(s, p, { ...forward, run: false }, 1 / hz);
    near(z - p.z, 3.3 + 2.4 * 0.08);
  }
});
test("prediction replays a sprint ramp without modifying authority and stop clears it", () => {
  const { s, p } = lane(),
    predict = prediction();
  for (let i = 0; i < 4; i++) predict.record(forward);
  const local = predict.read(s, p, 0);
  near(p.z, 8);
  for (let i = 0; i < 4; i++) move(s, p, forward, 0.04);
  near(p.z, local.z);
  near(p.boost, 0.5);
  move(s, p, { ...forward, z: 0 }, 0.04);
  assert.equal(p.boost, 0);
});
test("sprint turns arc, reversals brake, walking remains precise", () => {
  for (const hz of [25, 50, 100]) {
    const { s, p } = lane();
    const step = (k, n) => {
      for (let i = 0; i < n; i++) move(s, p, k, 1 / hz);
    };
    step(forward, hz);
    const z = p.z;
    step({ ...forward, x: 1, z: 0 }, hz * 0.2);
    assert.ok(p.x > 0.7 && p.x < 0.85 && z - p.z > 0.23 && z - p.z < 0.34);
    const x = p.x;
    step({ ...forward, x: -1, z: 0 }, hz * 0.04);
    assert.ok(p.x > x && p.x - x < 0.09 && p.boost < 0.14);
    step({ ...forward, x: -1, z: 0 }, hz * 0.16);
    assert.ok(p.x < x - 0.29);
    step({ ...forward, z: 0 }, 1);
    const before = p.z;
    step({ ...forward, run: false }, 1);
    near(p.z, before - 3.3 / hz);
  }
});
test("turns across the yaw seam, diagonal caps and rollback agree", () => {
  const { s, p } = lane();
  Object.assign(p, { z: 1 });
  const a = { ...forward, yaw: Math.PI - 0.001 };
  for (let i = 0; i < 10; i++) move(s, p, a, 0.04);
  move(s, p, { ...a, yaw: -Math.PI + 0.001 }, 0.04);
  near(p.boost, 1);
  const predict = prediction(),
    dir = { ...forward, x: 1 };
  const prev = structuredClone(p.heading);
  predict.record(dir);
  const local = predict.read(s, p, 0);
  assert.deepEqual(p.heading, prev);
  assert.ok(Math.hypot(local.x - p.x, local.z - p.z) <= 0.04 * 5.7);
  move(s, p, dir, 0.04);
  near(local.x, p.x);
  near(local.z, p.z);
});
test("blocked sprint never drains energy or banks speed", () => {
  const { s, p } = lane();
  p.z = -5.73;
  for (let i = 0; i < 150; i++) move(s, p, forward, 0.04);
  near(p.energy, 100);
  near(p.boost, 0);
  near(p.stride, 0);
});
test("exhaustion, cooldown and recovery use elapsed time, even while concealed", () => {
  for (const hz of [25, 60, 120]) {
    const { s, p } = lane();
    p.energy = 20;
    for (let i = 0; i < hz; i++) move(s, p, forward, 1 / hz);
    assert.ok(p.tired);
    near(p.energy, 0);
    move(s, p, forward, 0.04);
    assert.equal(p.motion, "Walk");
    near(p.energy, 0);
    p.hidden = 0;
    for (let i = 0; i < 2 * hz; i++) move(s, p, forward, 1 / hz);
    near(p.energy, 14 * (2.04 - 0.65));
    assert.ok(p.tired);
    for (let i = 0; i < hz; i++) move(s, p, forward, 1 / hz);
    assert.ok(!p.tired);
    delete p.hidden;
    move(s, p, forward, 1 / hz);
    assert.equal(p.motion, "Sprint");
  }
});
import { landing, vaultPose } from "../shared/vault.js";
import { footfalls } from "../src/engine/sound.js";
test("a running vault clears the desk in 560 ms, lands once and carries momentum", () => {
  const { s, p } = lane();
  s.players[0].x = -3;
  p.z = -3;
  for (let i = 0; i < 12; i++) move(s, p, forward, 0.04);
  const dest = landing(s, p),
    energy = p.energy;
  assert.ok(dest < -7);
  const sound = footfalls(),
    events = [];
  const hear = () => sound(s, p, 0, (m) => events.push(m));
  hear();
  for (let i = 0; i < 14; i++) {
    move(s, p, { ...forward, vault: i === 0 }, 0.04);
    hear();
    if (i === 6) {
      assert.equal(p.vault.fast, true);
      near(vaultPose(p).lift, 1);
      assert.ok(vaultPose(p, true).rise < vaultPose(p).rise);
    }
  }
  near(p.z, dest);
  near(p.energy, energy - 22);
  assert.ok(!p.vault && p.boost > 0);
  for (let i = 0; i < 5; i++) {
    move(s, p, { ...forward, z: 0 }, 0.04);
    hear();
  }
  assert.equal(events.length, 1);
  near(vaultPose(p).rise, 0);
});
test("other players cannot enter or double book a landing during a vault", () => {
  const s = start([1, 2, 3]),
    [h, p, q] = s.players;
  Object.assign(p, { x: 0, z: -5.4 });
  Object.assign(q, { x: 0.48, z: -5.3, yaw: 0 });
  Object.assign(h, { x: 0, z: -9 });
  move(s, p, { ...forward, vault: true }, 0.04);
  assert.ok(p.vault);
  assert.equal(landing(s, q), undefined);
  for (let i = 0; i < 10; i++) move(s, h, { ...forward, z: 1 }, 0.04);
  assert.ok(Math.abs(h.z - p.vault.to) >= 0.7);
  move(s, p, forward, 0.7);
  near(p.z, -7.46);
  assert.ok(!p.vault);
});
import { blocked, visible } from "../shared/world.js";
import { doorFraction, doorPose } from "../shared/props.js";
test("door blocks movement and sight during latch, pauses at a body, then resumes", () => {
  const { s, p } = lane(),
    q = s.players[0];
  Object.assign(p, { x: -3, z: 5 });
  Object.assign(q, { x: -5, z: 5 });
  action(s, p)[1]();
  resolve(s, 0.21);
  assert.ok(blocked(s, -4, 5));
  assert.ok(!visible(s, p, q));
  resolve(s, 0.7);
  assert.ok(s.swings[1].blocked);
  const pose = doorPose(1, doorFraction(s, 1));
  assert.ok(blocked(s, pose.x, pose.z, 0));
  assert.ok(!blocked(s, q.x, q.z));
  q.x = -7;
  resolve(s, 0.85);
  assert.equal(doorFraction(s, 1), 1);
  assert.ok(!blocked(s, -4, 5));
  assert.ok(visible(s, p, q));
});
test("a record commits at grip, never twice, and cancels out of range or if captured", () => {
  const s = start([1, 2, 3]),
    [, p, q] = s.players;
  Object.assign(p, { x: -11, z: 3 });
  Object.assign(q, { x: -11, z: 3 });
  action(s, p)[1]();
  assert.notEqual(action(s, q)?.[0], "Collect record");
  resolve(s, 0.31);
  assert.deepEqual(s.found, []);
  p.z = 4.55;
  resolve(s, 0.11);
  assert.deepEqual(s.found, []);
  action(s, q)[1]();
  q.caught = true;
  resolve(s, 0.4);
  assert.deepEqual(s.found, []);
  q.x = -8; // A nearby captured teammate would take priority over the record.
  p.z = 3;
  action(s, p)[1]();
  resolve(s, 0.34);
  assert.deepEqual(s.found, [1]);
  resolve(s, 1);
  assert.deepEqual(s.found, [1]);
});
import { chaseState, chaseStep, chaseHud } from "../shared/chase.js";
test("chase starts on input, rewards the sprint-vault-turn route and catches a walker", () => {
  for (const hz of [25, 50, 120]) {
    const s = chaseState("Medic"),
      [, p] = s.players;
    const wait = { ...forward, z: 0 };
    for (let i = 0; i < hz; i++) chaseStep(s, wait, 1 / hz);
    assert.equal(s.trial.elapsed, 0);
    assert.ok(chaseHud(s).hint.includes("start"));
    for (let i = 0; i < hz * 8 && !s.trial.result; i++) {
      const k = s.trial.cleared
        ? { ...forward, x: 1, z: -1 }
        : { ...forward, vault: landing(s, p) != null };
      chaseStep(s, k, 1 / hz);
    }
    assert.equal(s.trial.result, "Escaped");
    assert.ok(s.trial.best < 4 && s.trial.best > 3);
    const next = chaseState(p.appearance, s.trial.best);
    assert.equal(next.players[1].appearance, "Medic");
    for (let i = 0; i < hz * 6; i++)
      chaseStep(next, { ...forward, run: false }, 1 / hz);
    assert.equal(next.trial.result, "Caught");
    assert.equal(next.trial.best, s.trial.best);
  }
});
test("early vault prompt accepts 0–400 ms delay and rechecks the landing before takeoff", () => {
  for (const lag of [0, 0.1, 0.2, 0.3, 0.35, 0.4]) {
    const s = chaseState();
    let cue = -1;
    for (let i = 0; i < 410 && !s.trial.result; i++) {
      if (cue < 0 && chaseHud(s).hint.startsWith("Vault now")) cue = i;
      chaseStep(
        s,
        {
          ...forward,
          x: s.trial.cleared ? 1 : 0,
          vault: cue >= 0 && i === cue + Math.round(lag * 50),
        },
        0.02,
      );
    }
    assert.equal(s.trial.result, "Escaped", String(lag));
  }
  const { s, p } = lane();
  Object.assign(p, { z: -4.4, boost: 1 });
  s.players[0].x = -3;
  move(s, p, { ...forward, vault: true }, 0.02);
  assert.ok(p.queuedVault);
  Object.assign(s.players[0], { x: 0, z: -7.46 });
  for (let i = 0; i < 20; i++) move(s, p, forward, 0.02);
  assert.ok(!p.vault && !p.queuedVault);
});
test("sprinting behind reception stops outside the hooks of the key cabinet", () => {
  const { s, p } = lane();
  s.players[0].x=2 // Leave the route clear for this scenery collision check.
  Object.assign(p, { x: 0, z: -7.5 });
  for (let i = 0; i < 25; i++) move(s, p, forward, 0.04);
  assert.ok(p.z >= -9.05 && p.z < -8.8);
  assert.equal(p.motion, "Idle");
});
test("the trial clock stops at the lift while the pursuer finishes landing", () => {
  const s = chaseState(),
    [h, p] = s.players;
  for (let i = 0; i < 400 && !s.trial.result; i++)
    chaseStep(
      s,
      { ...forward, x: s.trial.cleared ? 1 : 0, vault: landing(s, p) != null },
      0.01,
    );
  assert.equal(s.trial.result, "Escaped");
  const time = s.trial.elapsed;
  for (let i = 0; i < 100; i++) chaseStep(s, forward, 0.01);
  near(s.trial.elapsed, time);
  assert.ok(!h.vault && !h.impact);
});
