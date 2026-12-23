import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { viewMotion, armTransition } from "../src/engine/viewMotion.js";
import { flashlight } from "../src/engine/flashlight.js";
import { gait } from "../shared/gait.js";

const player = () => ({ id: 1, role: "Detective", x: 0, z: 5, yaw: 0,
  motion: "Idle", boost: 0, stride: 0, light: true, battery: 100 });
const neutral = () => ({ bob: 0, sway: 0, brake: 0 });
const allZero = (pose) => Object.values(pose).every(v => v === 0);
test("directional inertia responds to starts, stops, strafes and reversals independent of render rate", () => {
  const results = [];
  for (const hz of [30, 60, 120]) {
    const dt = 1 / hz, step = viewMotion(), p = player();
    const sample = () => step(p, p.yaw, dt);
    assert.ok(allZero(sample()));
    Object.assign(p, { motion: "Walk", direction: Math.PI });
    let pose;
    for (let i = 0; i < hz / 10; i++) pose = sample();
    const start = pose.forward;
    assert.ok(start > .12 && start < .6);
    for (let i = 0; i < hz; i++) pose = sample();
    assert.ok(Math.abs(pose.forward) < .001);
    p.motion = "Idle";
    for (let i = 0; i < hz / 10; i++) pose = sample();
    const stop = pose.forward;
    assert.ok(stop < -.12);
    Object.assign(p, { motion: "Sprint", boost: 1, direction: Math.PI / 2 });
    for (let i = 0; i < hz; i++) sample();
    p.direction = -Math.PI / 2;
    for (let i = 0; i < hz / 10; i++) pose = sample();
    const reverse = pose.side;
    assert.ok(reverse < -.35 && Math.abs(pose.roll) <= .025);
    results.push([start, stop, reverse]);
    p.motion = "Idle";
    for (let i = 0; i < hz; i++) pose = sample();
    assert.ok(Math.max(...Object.values(pose).map(Math.abs)) < .001);
  }
  for (const row of results.slice(1))
    row.forEach((v, i) => assert.ok(Math.abs(v - results[0][i]) < .001));
});

test("turn cue uses short angle across wrap and discards interrupted or teleported input", () => {
  for (const hz of [30, 60, 120]) {
    const dt = 1 / hz, step = viewMotion(), p = player();
    let yaw = Math.PI - .05;
    step(p, yaw, dt);
    let pose;
    for (let i = 0; i < hz / 5; i++) {
      yaw = Math.atan2(Math.sin(yaw + 1.2 * dt), Math.cos(yaw + 1.2 * dt));
      pose = step(p, yaw, dt);
      assert.ok(pose.turn > 0 && pose.turn <= 1);
      assert.ok(Math.abs(pose.roll) <= .025);
    }
    assert.ok(pose.turn > .25);
    for (const guard of [{ vault: {} }, { cover: {} }, { hidden: 0 }, { caught: true }, { out: true }, { camera: "linen" }, { injured: 3 }, { gesture: {} }]) {
      assert.ok(allZero(step({ ...p, ...guard }, yaw + .15, dt)));
      assert.ok(allZero(step(p, yaw, dt)));
    }
    assert.ok(allZero(step(p, yaw + .1, dt, true)));
    assert.ok(allZero(step(p, yaw + .2, dt, false, true)));
    assert.ok(allZero(step({ ...p, x: 4 }, yaw + .3, dt)));
    assert.ok(allZero(step({ ...p, id: 2 }, yaw - .2, dt)));
  }
});

test("turning lamp uses wrapped, frame-rate-invariant angular lag and respects tuck", () => {
  const samples = [];
  for (const hz of [30, 60, 120]) {
    const p = player(), aim = flashlight(), dt = 1 / hz;
    let yaw = Math.PI - .05, pitch = 0, beam = aim(p, yaw, pitch, dt, neutral());
    for (let i = 0; i < hz / 2; i++) {
      yaw = Math.atan2(Math.sin(yaw + dt * .6), Math.cos(yaw + dt * .6));
      pitch += dt * .4;
      beam = aim(p, yaw, pitch, dt, neutral());
      assert.ok(beam.x > 0 && beam.y < 0 && beam.press === 0);
    }
    samples.push([beam.x, beam.y]);
    beam = aim(p, yaw + .03, pitch, dt, { ...neutral(), tuck: 1 });
    assert.equal(beam.x, 0); assert.equal(beam.y, 0);
    beam = aim({ ...p, x: 4 }, yaw + .13, pitch + .04, dt, neutral());
    assert.equal(beam.x, 0); assert.equal(beam.y, 0); assert.equal(beam.press, 0);
    beam = aim({ ...p, gesture: { kind: "reach" } }, yaw + .2, pitch + .1, dt, neutral());
    assert.equal(beam.x, 0); assert.equal(beam.y, 0);
    beam = aim(p, yaw, pitch, dt, neutral(), true);
    assert.equal(beam.x, 0); assert.equal(beam.y, 0);
  }
  for (const a of samples.slice(1))
    a.forEach((v, i) => assert.ok(Math.abs(v - samples[0][i]) < .0001));
});

test("gait drops stale sprint pose at location jumps and guarded actions", () => {
  const step = gait(), p = player();
  Object.assign(p, { motion: "Sprint", boost: 1, stride: 1.5 });
  for (let i = 0; i < 60; i++) step(p, 1 / 60);
  const moved = { ...p, x: 10, motion: "Idle", boost: 0, stride: 0 };
  let pose = step(moved, 1 / 60);
  for (const k of ["sway","bob","run","brake","roll"]) assert.equal(pose[k], 0, k);
  for (const flag of [{ vault: {} }, { cover: {} }, { hidden: 1 }, { gesture: { partner: 2 } }]) {
    for (let i = 0; i < 60; i++) step(p, 1 / 60);
    pose = step({ ...p, ...flag }, 1 / 60);
    for (const k of ["sway","bob","run","brake","roll"]) assert.equal(pose[k], 0, k);
  }
});

test("arm transitions preserve priority, wall tuck and lamp-relative finger transforms", () => {
  const p = player(), pose = { transition: { side: .7, forward: -.5, turn: .6, roll: .01 } };
  const left = new T.Group(), right = new T.Group(), finger = new T.Object3D();
  right.add(finger); finger.position.set(.04, .02, -.06);
  const before = finger.position.clone();
  armTransition(left, right, pose, p);
  assert.ok(left.position.length() > .01 && right.position.length() > .005);
  assert.ok(finger.position.equals(before));
  for (const extra of [{ tuck: 1 }, { reduced: true }, { inspection: { mix: 1 } }, { vaultHands: {} }, { assist: {} }]) {
    const l = new T.Group(), r = new T.Group();
    armTransition(l, r, { ...pose, ...extra }, p);
    assert.equal(r.position.length(), 0);
    if (!extra.tuck) assert.equal(l.position.length(), 0);
  }
});

test("real Full/Lite hand rigs keep lamp grip during starts, reversals, turns and recovery", async () => {
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { loadCast, roles } = await import("./castFixture.js");
  const { hands } = await import("../src/engine/hands.js");
  const original = GLTFLoader.prototype.loadAsync;
  let count = 0, maxDrift = 0, maxCue = 0;
  GLTFLoader.prototype.loadAsync = url => {
    const [, folder, filename] = url.split("/");
    return loadCast(filename.replace(".glb", ""), folder);
  };
  try {
    for (const role of roles) for (const lite of [true, false]) {
      let snapshot;
      const renderer = { domElement: { width: 1280, height: 720 }, clearDepth() {},
        render(scene, camera) {
          scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
          const lamp = scene.getObjectByName("View lamp");
          snapshot = {
            pads: ["Thumb", "Index", "Middle", "Ring", "Little"].map(k =>
              lamp.worldToLocal(scene.getObjectByName(k + "3L").getWorldPosition(new T.Vector3()))),
            center: lamp.getWorldPosition(new T.Vector3()).project(camera),
          };
        }
      };
      const draw = hands(renderer, e => { throw e; }, lite);
      assert.ok(await draw.ready(role));
      for (const [width,height] of [[1280,720],[393,820]]) {
        Object.assign(renderer.domElement, { width,height });
        const p = { ...player(), role }, gaitStep = gait(), move = viewMotion(), aim = flashlight();
        let reference;
        const dt = 1/60;
        for (let i=0;i<180;i++) {
          const turning = i >= 30 && i < 66;
          p.yaw += turning ? dt * 1.8 : 0;
          p.motion = i < 10 || i >= 140 ? "Idle" : i >= 100 ? "Sneak" : i >= 30 ? "Sprint" : "Walk";
          p.low = p.motion === "Sneak";
          p.boost = p.motion === "Sprint" ? 1 : 0;
          p.direction = i < 70 ? Math.PI : i < 100 ? Math.PI / 2 : -Math.PI / 2;
          if (p.motion !== "Idle") p.stride += .045;
          const reduced = i >= 160;
          const pose = { ...gaitStep(p,dt,reduced), arc:0,land:0,cover:0,brace:0,
            tuck: i >= 115 && i < 140 ? 1 : 0, reduced };
          pose.transition = move(p,p.yaw,dt,reduced);
          pose.light = aim(p,p.yaw,0,dt,pose,reduced);
          maxCue = Math.max(maxCue, Math.abs(pose.transition.side), Math.abs(pose.transition.forward));
          draw(p,i*dt,dt,false,pose);
          reference ??= snapshot.pads.map(v => v.clone());
          for (const [j,pad] of snapshot.pads.entries()) {
            const d = pad.distanceTo(reference[j]);
            maxDrift = Math.max(maxDrift,d);
            assert.ok(d < 1e-5, role + " " + d);
            count++;
          }
          assert.ok(snapshot.center.x > 0 && Math.abs(snapshot.center.z) < 1);
          if (reduced) assert.ok(allZero(pose.transition));
        }
      }
      draw.dispose();
    }
  } finally { GLTFLoader.prototype.loadAsync = original; }
  console.log({ firstPersonTransitionPadSamples: count, maxLocalDrift: maxDrift, maxDirectionalCue: maxCue });
});
