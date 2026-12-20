import test from "node:test";
import assert from "node:assert/strict";
import { lightState } from "../src/engine/lighting.js";
test("lighting preserves blackout, regional palettes and reduced motion", () => {
  const hall = { x: 0, z: 4 },
    lit = lightState(hall, false, 0, 8, false);
  assert.equal(lit.power, 1);
  for (const eye of [
    hall,
    { x: -40, z: 0 },
    { x: 40, z: 0 },
    { x: 0, z: 18 },
  ]) {
    const off = lightState(eye, true, 0, 8, true);
    assert.equal(off.power, 0);
    assert.ok(off.sky > 0 && off.sky < lit.sky);
    assert.deepEqual(lightState(eye, true, 0, 0, true), off);
    if (eye !== hall) assert.notEqual(off.fog, lit.fog);
  }
  assert.ok(lightState(hall, false, 0, 0, false).sky > lit.sky);
});
import * as T from "three";
import { ceilingKey } from "../src/engine/shadow.js";
test("overhead shadows use actual lamp locations and switch off during an outage", () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  camera.position.set(0, 1.6, 8);
  const key = ceilingKey(scene, camera, [
    [0, 2.6, 3, 0xffbb88, 22],
    [5, 1, 5, 0xffbb88, 15],
  ]);
  key(1, 1);
  const light = scene.getObjectByName("Ceiling key");
  assert.equal(light.castShadow, true);
  assert.ok(light.intensity > 0);
  assert.deepEqual(light.position.toArray(), [0, 2.6, 3]);
  key(0, 2);
  assert.equal(light.intensity, 0);
  assert.equal(light.shadow.autoUpdate, false);
  camera.position.x = 40;
  key(1, 3);
  assert.equal(light.intensity, 0);
});
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { attention } from "../src/engine/face.js";
import { start } from "../shared/match.js";
test("visible Silencer triggers alarm, pain and breathing recover on both model tiers", async () => {
  const s = start([0, 1]),
    [hunter, viewer] = s.players;
  Object.assign(viewer, { x: 0, z: 3 });
  Object.assign(hunter, { x: 0, z: 5 });
  const focus = attention(s, viewer);
  assert.ok(focus.threat);
  for (const folder of ["models", "lite"])
    for (const name of roles) {
      const cast = await loadCast(name, folder);
      const { play, scene } = animateCast(name, cast, folder === "lite");
      const skin = scene.getObjectByName("Skin");
      for (let i = 0; i < 10; i++) play("Idle", 0.04, {}, focus);
      if (!skin) {
        assert.equal(name, "Silencer");
        continue;
      }
      const weights = skin.morphTargetInfluences;
      assert.ok(weights[2] > 0.9);
      for (let j = 2; j < 5; j++)
        assert.ok(
          skin.geometry.morphAttributes.position[j].array.some(
            (n) => Math.abs(n) > 0.001,
          ),
        );
      for (let i = 0; i < 10; i++) play("Sprint", 0.04, { injured: 10 });
      assert.ok(weights[3] > 0.9 && weights[4] > 0.2);
      for (let i = 0; i < 45; i++) play("Idle", 0.04);
      assert.ok(weights.slice(2).every((w) => w < 0.003));
    }
});
import { action, resolve } from "../shared/match.js";
import { gesture, durations } from "../shared/gestures.js";
import { aimPoint, doorFraction, doorPose } from "../shared/props.js";
test("latch turns before the panel moves, follows its hinge and reverses continuously", () => {
  const s = start([0, 1]),
    p = s.players[1];
  Object.assign(p, { x: -3, z: 5 });
  action(s, p)[1]();
  assert.ok(s.open[1]);
  assert.equal(doorFraction(s, 1), 0);
  resolve(s, 0.22);
  assert.ok(gesture(p).grip > 0.2);
  assert.equal(doorFraction(s, 1), 0);
  assert.deepEqual(aimPoint(s, p), p.gesture.target);
  resolve(s, 0.22);
  const f = doorFraction(s, 1);
  assert.ok(f > 0 && f < 1);
  assert.ok(doorPose(1, f).x < -4);
  assert.notEqual(aimPoint(s, p).x, p.gesture.target.x);
  action(s, p)[1]();
  assert.equal(doorFraction(s, 1), f);
  resolve(s, 1);
  assert.equal(doorFraction(s, 1), 0);
  assert.ok(!s.open[1]);
});
test("pickups identify the record and time the grip, pull, and release", () => {
  const s = start([0, 1]),
    p = s.players[1];
  Object.assign(p, { x: -11, z: 3 });
  action(s, p)[1]();
  assert.equal(p.gesture.record, 1);
  assert.equal(gesture(p).grip, 0);
  resolve(s, 0.41);
  assert.ok(gesture(p).grip > 0.97);
  resolve(s, 0.2);
  assert.ok(gesture(p).retract > 0.95);
  resolve(s, 0.25);
  assert.equal(gesture(p).grip, 0);
  for (const [kind, duration] of Object.entries(durations)) {
    for (let i = 0; i <= 50; i++) {
      const values = gesture({
        gesture: { kind, remaining: (duration * i) / 50 },
      });
      assert.ok(Object.values(values).every(Number.isFinite));
      if (!i || i === 50) assert.equal(values.reach, 0);
    }
  }
});
import { rehearsal } from "../src/engine/rehearsal.js";
test("solo lighting demo stays in the corridor and respects reduced motion", () => {
  for (let j = 0; j < 100; j++) {
    const q = rehearsal(j / 10, false);
    assert.ok(q.z >= 1.19 && q.z <= 6.21);
    assert.equal(rehearsal(j / 10, true).motion, "Idle");
    assert.equal(rehearsal(j / 10, true).z, 4.74);
  }
});

import { moon, windowLight } from "../src/engine/moon.js";
test("moonlight fades at thresholds, stays in window rooms and survives a power cut", () => {
  const scene = new T.Scene(),
    update = moon(scene);
  const light = scene.getObjectByName("Moon through glass");
  for (const [x, z] of [
    [-8, -5],
    [-8, 5],
    [9, 4],
  ]) {
    const eye = { x, z };
    update(eye, 0.22);
    assert.ok(light.intensity > 0 && light.map.isDataTexture);
    assert.equal(Math.sign(light.position.x), Math.sign(x));
    assert.ok(Math.abs(light.target.position.x) < Math.abs(light.position.x));
    assert.ok(
      windowLight({ ...eye, x: Math.sign(x) * 4.1 }, 0.22).strength <
        light.intensity * 0.05,
    );
  }
  for (const [x, z] of [
    [0, 0],
    [8, -5],
    [40, 1],
    [-40, 1],
    [3, 14],
  ]) {
    update({ x, z }, 0.55);
    assert.equal(light.intensity, 0);
  }
});
