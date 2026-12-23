import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";
import { hands } from "../src/engine/hands.js";
import { gait } from "../shared/gait.js";
import { exertion, lampEffort } from "../src/engine/exertion.js";
import { flashlight } from "../src/engine/flashlight.js";
import { spend, recover } from "../shared/stamina.js";
import { lampRadius } from "../src/engine/pressure.js";

const dt = 0.04;
const player = (role) => ({
  id: 1, role, x: 0, z: 5, yaw: 0.25, pitch: -0.1, stride: 0,
  motion: "Sprint", boost: 1, light: true, battery: 100, energy: 100
});
function advance(p, i) {
  if (i < 125) {
    spend(p, 20 * dt);
    p.stride += 5.7 / 1.27 * dt;
  } else {
    p.motion = "Idle";
    p.boost = 0;
    recover(p, dt);
  }
}

test("every observer cast shares the sprint phase, fatigue and visible lamp grip through recovery", async () => {
  let samples = 0, maxAim = 0;
  for (const role of roles)
    for (const lite of [true, false]) {
      const rig = await loadCast(role, lite ? "lite" : "models");
      const actor = animateCast(role, rig, lite), sync = fieldLamp(actor.scene);
      const p = player(role), step = gait(), exert = exertion();
      actor.scene.rotation.y = p.yaw + Math.PI;
      const garment = actor.scene.children.find(m => m.morphTargetDictionary?.Inhale != null);
      const recovered = [];
      for (let i = 0; i < 325; i++) {
        advance(p, i);
        const pose = step(p, dt);
        exert(p, pose, dt, false);
        const remote = actor.play(p.motion, dt, p);
        for (const key of ["pump", "fatigue", "breath", "armRaise"])
          assert.equal(remote[key], pose[key], role + " " + key);
        const torch = sync(p, dt, false, undefined, remote);
        actor.scene.updateMatrixWorld(true);
        const offset = lampEffort(remote);
        const yaw = p.yaw - offset.x, pitch = p.pitch + offset.y;
        const expected = new T.Vector3(-Math.cos(pitch) * Math.sin(yaw),
          Math.sin(pitch), -Math.cos(pitch) * Math.cos(yaw));
        const aim = torch.getWorldDirection(new T.Vector3()).angleTo(expected);
        maxAim = Math.max(maxAim, aim);
        assert.ok(aim < 0.035);
        for (const digit of ["Thumb", "Index", "Middle", "Ring", "Little"]) {
          const v = new T.Vector3(...(digit === "Thumb" ? [0.015, -0.013, 0.002] : [0.009, -0.011, -0.002]));
          v.applyMatrix4(rig.bones[digit + "3L"].matrixWorld);
          torch.worldToLocal(v);
          const radius = Math.hypot(v.x, v.y);
          assert.ok(radius >= lampRadius - 0.001 && radius <= (digit === "Thumb" ? 0.045 : 0.036), role + " " + digit + " " + radius);
          samples++;
        }
        assert.ok(garment.morphTargetInfluences[2] >= 0 && garment.morphTargetInfluences[2] <= 1);
        if (i === 155) assert.ok(remote.fatigue > 0.98 && p.tired);
        if (i >= 135 && i < 175) recovered.push(garment.morphTargetInfluences[2]);
      }
      assert.ok(Math.max(...recovered) - Math.min(...recovered) > 0.65);
      Object.assign(p, { energy: 0, tired: true });
      const reduced = actor.play(p.motion, dt, p, undefined, true);
      assert.equal(reduced.fatigue, 0);
      assert.equal(reduced.breath, 0);
      assert.equal(garment.morphTargetInfluences[2], 0);
      const torch = sync(p, dt, true, undefined, reduced);
      const expected = new T.Vector3(-Math.cos(p.pitch) * Math.sin(p.yaw),
        Math.sin(p.pitch), -Math.cos(p.pitch) * Math.cos(p.yaw));
      assert.ok(torch.getWorldDirection(new T.Vector3()).distanceTo(expected) < 1e-5);
      p.vault = {};
      const blocked = actor.play("Idle", dt, p);
      assert.equal(blocked.fatigue, 0);
      assert.equal(sync(p, dt, false, undefined, blocked), undefined);
      assert.equal(torch.visible, false);
    }
  console.log({ observerPadSamples: samples, maxAimErrorRadians: maxAim });
});

test("actual first-person rigs keep lamp grip invariant in both screen shapes during sprint and recovery", async () => {
  const original = GLTFLoader.prototype.loadAsync;
  let count = 0, maxDrift = 0;
  GLTFLoader.prototype.loadAsync = (url) => {
    const [, folder, filename] = url.split("/");
    return loadCast(filename.replace(".glb", ""), folder);
  };
  try {
    for (const role of roles)
      for (const lite of [true, false]) {
        let snapshot;
        const renderer = { domElement: { width: 1280, height: 720 }, clearDepth() {},
          render(scene, camera) {
            scene.updateMatrixWorld(true);
            camera.updateMatrixWorld(true);
            const torch = scene.getObjectByName("View lamp");
            const pads = ["Thumb", "Index", "Middle", "Ring", "Little"].map(k =>
              torch.worldToLocal(scene.getObjectByName(k + "3L").getWorldPosition(new T.Vector3())));
            const center = torch.getWorldPosition(new T.Vector3()).project(camera);
            snapshot = { pads, center, free: scene.getObjectByName("HandR").getWorldPosition(new T.Vector3()) };
          }
        };
        const draw = hands(renderer, e => { throw e; }, lite);
        assert.ok(await draw.ready(role));
        for (const [width, height] of [[1280, 720], [393, 820]]) {
          Object.assign(renderer.domElement, { width, height });
          const p = player(role), step = gait(), exert = exertion(), beam = flashlight();
          let reference, freeMin = Infinity, freeMax = -Infinity;
          for (let i = 0; i < 325; i++) {
            advance(p, i);
            const pose = { ...step(p, dt), arc: 0, land: 0, cover: 0, tuck: 0, brace: 0 };
            exert(p, pose, dt, false);
            pose.light = beam(p, p.yaw, p.pitch, dt, pose);
            draw(p, i * dt, dt, false, pose);
            reference ??= snapshot.pads.map(v => v.clone());
            for (const [j, pad] of snapshot.pads.entries()) {
              maxDrift = Math.max(maxDrift, pad.distanceTo(reference[j]));
              assert.ok(pad.distanceTo(reference[j]) < 1e-5);
              count++;
            }
            assert.ok(snapshot.center.x > 0 && Math.abs(snapshot.center.z) < 1);
            if (i < 125) {
              freeMin = Math.min(freeMin, snapshot.free.z);
              freeMax = Math.max(freeMax, snapshot.free.z);
            }
          }
          assert.ok(freeMax - freeMin > 0.02);
        }
        draw.dispose();
      }
  } finally { GLTFLoader.prototype.loadAsync = original; }
  console.log({ firstPersonPadSamples: count, maxLocalDrift: maxDrift });
});
