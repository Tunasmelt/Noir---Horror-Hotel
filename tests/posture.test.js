import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { start } from "../shared/match.js";
import { blocked } from "../shared/world.js";
import { gait } from "../shared/gait.js";
import { lean } from "../shared/lean.js";
import { clearance } from "../src/engine/handling.js";
import { leanView, safeLampOrigin, armPosture, torsoLean } from "../src/engine/posture.js";
import { loadCast, roles } from "./castFixture.js";

test("peek response settles consistently across frame rates and resets on guarded states", () => {
  const s = start([1, 2]);
  const p = { ...s.players[1], x: 3.5, z: 5, lean: 1 };
  s.open[3] = true;
  for (const hz of [30, 60, 120]) {
    const view = leanView(), dt = 1 / hz;
    const first = view(s, p, 0, dt);
    assert.ok(first.shift > 0 && first.shift < .4);
    let result;
    for (let i = 0; i < hz; i++) result = view(s, p, 0, dt);
    assert.ok(result.shift > .449);
    const closed = structuredClone(s); closed.open[3] = false;
    assert.ok(view(closed, p, 0, dt).shift < .24);
    const reduced = view(s, p, 0, dt, true);
    assert.equal(reduced.shift, .45);
    assert.equal(reduced.roll, 0);
    for (const guard of [{ cover: {} }, { gesture: { partner: 2 } }, { injured: 9 }, { vault: {} }, { camera: "linen" }]) {
      assert.equal(view(s, { ...p, ...guard }, 0, dt).shift, 0);
      assert.ok(view(s, p, 0, dt).shift < .4);
    }
    assert.equal(view(s, { ...p, id: 5, lean: 0 }, 0, dt).shift, 0);
  }
});

test("crouch arm blend follows eye height and avoids interaction overrides", () => {
  const step = gait(), p = { low: true, motion: "Crouch" };
  const first = step(p, 1 / 60);
  assert.ok(first.crouch > 0 && first.crouch < 1);
  const pose = step(p, .01, true);
  assert.equal(pose.crouch, 1);
  assert.equal(pose.height, 1);
  assert.equal(step({ ...p, injured: 1 }, .01, true).crouch, 0);
  const l = new T.Group(), r = new T.Group();
  armPosture(l, r, pose, p);
  assert.ok(l.position.y > 0 && r.position.y > 0);
  for (const extra of [{ gesture: { partner: 1 } }, { vault: {} }, { cover: {} }, { injured: 3 }]) {
    const l = new T.Group(), r = new T.Group();
    armPosture(l, r, pose, { ...p, ...extra });
    assert.equal(l.position.length() + r.position.length(), 0);
  }
});

test("lamp swept clearance follows peek and mounted origin stays on the clear side", () => {
  const s = start([1, 2]), camera = new T.PerspectiveCamera();
  let changed = 0, clipped = 0, samples = 0;
  for (let x = -5; x <= 5; x += .2) for (let z = 2; z <= 8; z += .2) {
    if (blocked(s, x, z, .22)) continue;
    const p = { x, z };
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const o = lean(s, p, yaw, 1);
      if (!o.shift) continue;
      const a = clearance(s, p, yaw, 0), b = clearance(s, p, yaw, 0, o);
      if (Math.abs(a - b) > .1) changed++;
      camera.position.set(x + o.x, 1, z + o.z);
      camera.rotation.set(0, yaw, o.roll, "YXZ");
      const mount = safeLampOrigin(s, camera);
      const world = camera.localToWorld(new T.Vector3(mount.x, mount.y, mount.z));
      assert.ok(!blocked(s, world.x, world.z, .012));
      if (mount.x < .105) clipped++;
      samples++;
    }
  }
  camera.position.set(13.75, 1, -9);
  camera.rotation.set(0, 0, 0);
  const edge = safeLampOrigin(s, camera);
  assert.ok(edge.x < .105);
  assert.ok(!blocked(s, camera.position.x + edge.x, -9 + edge.z, .012));
  assert.ok(changed > 10 && samples > 100);
  console.log({ samples, changed, clipped });
});

test("every Full and Lite rig bends toward the viewing side without pivoting either foot", async () => {
  let samples = 0;
  for (const role of roles) for (const folder of ["models", "lite"]) {
    const rig = await loadCast(role, folder), { scene, bones } = rig;
    const bend = torsoLean(bones);
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      scene.rotation.y = yaw + Math.PI;
      const right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      for (const shift of [-.45, .45]) {
        const spine = bones.Spine.quaternion.clone(), head = bones.Head.quaternion.clone();
        const before = bones.Head.getWorldPosition(new T.Vector3());
        const left = bones.FootL.getWorldPosition(new T.Vector3()), foot = bones.FootR.getWorldPosition(new T.Vector3());
        bend({ yaw, leanOffset: { shift } });
        const delta = bones.Head.getWorldPosition(new T.Vector3()).sub(before);
        assert.ok(delta.dot(right) * Math.sign(shift) > .095, role + " " + yaw + " " + delta.toArray());
        assert.ok(bones.FootL.getWorldPosition(new T.Vector3()).distanceTo(left) < 1e-8);
        assert.ok(bones.FootR.getWorldPosition(new T.Vector3()).distanceTo(foot) < 1e-8);
        bones.Spine.quaternion.copy(spine);
        bones.Head.quaternion.copy(head);
        samples++;
      }
    }
  }
  console.log({ torsoSamples: samples });
});

test("animated standing and crouched observers preserve leg poses and the lamp grip", async () => {
  const { animateCast } = await import("../src/engine/actors.js");
  const { fieldLamp } = await import("../src/engine/fieldLamp.js");
  const { lampRadius } = await import("../src/engine/pressure.js");
  let samples = 0;
  for (const role of roles) for (const lite of [true, false]) {
    const rig = await loadCast(role, lite ? "lite" : "models");
    const actor = animateCast(role, rig, lite), updateLamp = fieldLamp(actor.scene);
    const p = { role, x: 0, z: 5, yaw: .73, pitch: 0, energy: 100, battery: 100, light: true, stride: 0 };
    actor.scene.rotation.y = p.yaw + Math.PI;
    const right = new T.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    for (const mode of ["Idle", "Crouch", "Sneak"]) {
      p.low = mode !== "Idle";
      p.motion = mode;
      for (let i = 0; i < 40; i++) actor.play(mode, .025, p, undefined, true);
      actor.play(mode, 0, p, undefined, true);
      const head = rig.bones.Head.getWorldPosition(new T.Vector3());
      const feet = ["FootL", "FootR"].map(name => rig.bones[name].getWorldPosition(new T.Vector3()));
      const offset = { shift: .45, x: .45 * right.x, z: .45 * right.z };
      const leaning = { ...p, leanOffset: offset };
      const effort = actor.play(mode, 0, leaning, undefined, true);
      const delta = rig.bones.Head.getWorldPosition(new T.Vector3()).sub(head);
      assert.ok(delta.dot(right) > .045, role + " " + mode + " " + delta.toArray());
      for (const [i, name] of ["FootL", "FootR"].entries())
        assert.ok(rig.bones[name].getWorldPosition(new T.Vector3()).distanceTo(feet[i]) < .006);
      const lamp = updateLamp(leaning, 0, true, undefined, effort);
      actor.scene.updateMatrixWorld(true);
      for (const digit of ["Thumb", "Index", "Middle", "Ring", "Little"]) {
        const point = new T.Vector3(...(digit === "Thumb" ? [.015,-.013,.002] : [.009,-.011,-.002]));
        point.applyMatrix4(rig.bones[digit + "3L"].matrixWorld);
        lamp.worldToLocal(point);
        const radius = Math.hypot(point.x, point.y);
        assert.ok(radius >= lampRadius - .001 && radius <= (digit === "Thumb" ? .045 : .036));
        samples++;
      }
    }
  }
  console.log({ animatedLampPadSamples: samples });
});
