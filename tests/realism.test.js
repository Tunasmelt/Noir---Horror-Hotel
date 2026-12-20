import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { roles, loadCast } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { attention } from "../src/engine/face.js";
test("every face tracks, exposed lids close and reopen, brows and jaw respond to stress", async () => {
  for (const role of roles) {
    const cast = await loadCast(role),
      { play, scene } = animateCast(role, cast);
    const skin = scene.getObjectByName("Skin");
    let max = 0,
      min = 1;
    for (let i = 0; i < 190; i++) {
      play("Sprint", 1 / 60, undefined, new T.Vector3(1, 1.7, 2));
      if (skin) {
        max = Math.max(max, skin.morphTargetInfluences[0]);
        if (max > 0.9) min = Math.min(min, skin.morphTargetInfluences[0]);
      }
    }
    if (!skin) {
      assert.equal(role, "Silencer");
      continue;
    }
    assert.ok(
      max > 0.98 && min === 0 && skin.morphTargetInfluences[1] > 0.6,
      role,
    );
    assert.ok(
      skin.geometry.morphAttributes.position[0].array.some((v) => v < -0.003),
    );
    assert.ok(
      cast.bones.EyeL.rotation.y > 0.1 && cast.bones.Jaw.rotation.x > 0.03,
    );
  }
});
test("concealed players cannot attract gaze", () => {
  const observer = { x: 0, z: 0 };
  assert.equal(
    attention({ players: [observer, { hidden: 0, x: 0, z: 1 }] }, observer),
    undefined,
  );
});
test("full material detail retains skin maps and uses filtered strand coverage, lite skips expensive maps", async () => {
  for (const lite of [false, true]) {
    const cast = await loadCast("Medic");
    const base = cast.scene.getObjectByName("Skin").material.map;
    animateCast("Medic", cast, lite);
    const skin = cast.scene.getObjectByName("Skin").material,
      hair = cast.scene.getObjectByName("Hair").material;
    assert.equal(skin.map, base);
    assert.equal(!!skin.bumpMap, !lite);
    assert.equal(!!hair.sheen, !lite);
    assert.ok(hair.alphaTest > 0);
  }
});
import { action, start } from "../shared/match.js";
import { strideLength } from "../shared/gait.js";
test("door gesture transmits a handle position and wrist IK reaches within 1mm for reachable points", async () => {
  const s = start([0, 1]),
    p = s.players[1];
  Object.assign(p, { x: -3.4, z: -4.28 });
  action(s, p)[1]();
  assert.deepEqual(p.gesture.target, {
    x: -4 + 0.226,
    y: 1.04,
    z: -5 + (0.72 - 0.133),
  });
  for (const role of roles) {
    const cast = await loadCast(role),
      a = animateCast(role, cast);
    const wrist = cast.bones.ArmR.getWorldPosition(new T.Vector3()).add(
      new T.Vector3(0, -0.16, 0.32),
    );
    const target = wrist.clone();
    target.z += 0.075 * a.scene.scale.y;
    a.play("Idle", 0.01, {
      gesture: { kind: "push", remaining: 0.24, target },
    });
    const at = cast.bones.HandR.getWorldPosition(new T.Vector3());
    assert.ok(at.distanceTo(wrist) < 0.001, role + " " + at.distanceTo(wrist));
  }
});
test("planted left ankle holds through mid-stance on a straight walk", async () => {
  const cast = await loadCast("Detective"),
    a = animateCast("Detective", cast),
    zs = [];
  for (let i = 0; i <= 12; i++) {
    const stride = 0.16 + i * 0.025;
    a.scene.position.z = stride * strideLength.Walk;
    a.play("Walk", 0.016, { stride });
    zs.push(cast.bones.FootL.getWorldPosition(new T.Vector3()).z);
  }
  const drift = Math.max(...zs) - Math.min(...zs);
  console.log("mid-stance drift (mm)", drift * 1000);
  assert.ok(drift < 0.012);
});
test("secondary motion moves, settles, and disables on reduced motion for all roles", async () => {
  for (const role of roles) {
    const cast = await loadCast(role),
      a = animateCast(role, cast);
    const pieces = [];
    cast.scene.traverse((m) => {
      if (m.morphTargetDictionary?.Follow === 1) pieces.push(m);
    });
    assert.ok(pieces.length >= (role === "Silencer" ? 1 : 2), role);
    for (let i = 0; i < 20; i++) a.play("Sprint", 0.03);
    for (const m of pieces) {
      assert.ok(m.morphTargetInfluences[1] > 0.34);
      assert.ok(
        m.geometry.morphAttributes.position[0].array.some((x) => x > 0.001),
        role + " " + m.name,
      );
    }
    for (let i = 0; i < 40; i++) a.play("Idle", 0.03);
    assert.ok(Math.abs(pieces[0].morphTargetInfluences[1]) < 0.002);
    a.play("Sprint", 0.1, undefined, undefined, true);
    assert.ok(
      pieces.every((part) => part.morphTargetInfluences.every((w) => w === 0)),
    );
  }
});
import { bindHands } from "../src/engine/viewRig.js";
test("role-specific first person meshes use both wrists and all 30 articulated finger bones", async () => {
  for (const name of roles) {
    const { scene, bones } = await loadCast(name, "hands");
    const mesh = scene.getObjectByProperty("isSkinnedMesh", true);
    const { skinIndex, skinWeight } = mesh.geometry.attributes,
      used = new Set();
    skinIndex.array.forEach((id, i) => {
      if (skinWeight.array[i] > 0.001) used.add(mesh.skeleton.bones[id].name);
    });
    assert.equal(
      [...used].filter((n) => /^(Thumb|Index|Middle|Ring|Little)/.test(n))
        .length,
      30,
      name,
    );
    const arms = [{ g: new T.Group() }, { g: new T.Group() }],
      pose = bindHands(scene, arms, name);
    pose(0, false, 0);
    const angle = bones.Middle2R.rotation.z,
      thumb = bones.Thumb2L.rotation.z;
    pose(1, true, 1);
    assert.notEqual(bones.Middle2R.rotation.z, angle);
    assert.notEqual(bones.Thumb2L.rotation.z, thumb);
    scene.updateMatrixWorld(true);
    assert.ok(bones.HandR.getWorldPosition(new T.Vector3()).length() < 0.1);
    assert.ok(bones.HandL.getWorldPosition(new T.Vector3()).length() < 0.1);
  }
});
test("lite rigs retain all 55 weighted joints and clips, reduce geometry, and run each pose", async () => {
  for (const role of roles) {
    const cast = await loadCast(role, "lite"),
      a = animateCast(role, cast, true),
      used = new Set();
    let tris = 0;
    cast.scene.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      tris += m.geometry.index.count / 3;
      const { skinWeight, skinIndex } = m.geometry.attributes;
      skinWeight.array.forEach((w, i) => {
        if (w > 0.001) used.add(skinIndex.array[i]);
      });
    });
    assert.equal(used.size, 55, role);
    assert.equal(cast.animations.length, 6);
    assert.ok(tris < 23000);
    for (const mode of [
      ...cast.animations.map((c) => c.name),
      "Crawl",
      "Limp",
    ]) {
      a.play(mode, 0.05, { stride: 0.12 });
      a.scene.updateMatrixWorld(true);
      for (const b of Object.values(cast.bones))
        assert.ok(b.matrixWorld.elements.every(Number.isFinite));
    }
  }
});
test("nearby crouched players draw a lower gaze and closed doors block tracking", () => {
  const state = start([0, 1]),
    [observer, target] = state.players;
  Object.assign(observer, { x: -3, z: -5 });
  Object.assign(target, { x: -5, z: -5, low: true });
  assert.equal(attention(state, observer), undefined);
  state.open[0] = true;
  assert.equal(attention(state, observer).y, 1.14);
  target.motion = "Prone";
  assert.equal(attention(state, observer).y, 0.4);
});

test("skin shading follows each fitted eye line, keeps UVs and skips relief in Lite", async () => {
  for (const role of roles)
    for (const lite of [true, false]) {
      const cast = await loadCast(role, "hands");
      const mesh = cast.scene.getObjectByProperty("isSkinnedMesh", true);
      const base = mesh.material.map;
      bindHands(
        cast.scene,
        [{ g: new T.Group() }, { g: new T.Group() }],
        role,
        lite,
      );
      assert.equal(mesh.material.map, base);
      if (role === "Silencer") {
        assert.equal(mesh.material.vertexColors, false);
        continue;
      }
      assert.equal(mesh.material.vertexColors, true);
      assert.equal(!!mesh.material.bumpMap, !lite);
      assert.ok(
        mesh.geometry.attributes.color.array.every((v) => v > 0 && v <= 1),
      );
    }
});
