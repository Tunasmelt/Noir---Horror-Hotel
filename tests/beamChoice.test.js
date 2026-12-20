import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { start } from "../shared/match.js";
import { snapshots } from "../shared/snapshots.js";
import { previewLamp } from "../shared/prediction.js";
import { observerLight } from "../src/engine/observerLight.js";
import { controls } from "../src/engine/controls.js";
test("unsent torch input previews once and never drains or unstows a blocked lamp", () => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  try {
    const input = controls(new EventTarget(), true, 0);
    const p = Object.freeze({ light: true, battery: 20 });
    input.press("KeyF");
    assert.equal(previewLamp(p, input.pendingLight).light, false);
    assert.equal(input.read(0.04).light, false);
    assert.equal(previewLamp(p, input.pendingLight), p);
    input.press("KeyF");
    assert.deepEqual(
      previewLamp({ ...p, light: false }, input.pendingLight),
      p,
    );
    for (const state of [
      { hidden: 0 },
      { vault: {} },
      { caught: true },
      { battery: 0 },
      { gesture: { kind: "assist" } },
      { motion: "Prone" },
      { camera: true },
    ]) {
      assert.equal(
        previewLamp({ ...p, light: false, ...state }, true).light,
        false,
      );
    }
    input.dispose();
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});
test("remote ignition uses the new aim immediately without teleporting or losing subsequent interpolation", () => {
  const buffer = snapshots(85);
  let latest;
  const push = (t, light, yaw) => {
    latest = {
      time: 900 - t / 1000,
      players: [{ id: 2, x: t / 100, z: 1, light, yaw, pitch: yaw / 3 }],
    };
    buffer.push(latest, t);
  };
  const at = (t) => buffer.read(t, latest, 1).players[0];
  push(0, false, 0);
  push(40, true, 1);
  push(80, true, 2);
  assert.equal(at(105).yaw, 1);
  assert.equal(at(105).pitch, 1 / 3);
  assert.equal(at(105).x, 0.2);
  assert.equal(at(145).yaw, 1.5);
  push(120, false, 0);
  assert.equal(at(150).light, false);
  push(160, true, -1);
  assert.equal(at(165).yaw, -1);
});
test("Lite prioritizes a corridor beam, releases its shadow and keeps unlit actors irrelevant", () => {
  const s = start([1, 2, 3, 4]),
    [enemy, a, p, b] = s.players;
  Object.assign(p, { x: 0, z: 8 });
  Object.assign(a, { x: -1.65, z: 5.25, light: true });
  Object.assign(b, { x: 1.4, z: 7, light: true });
  enemy.light = false;
  const camera = new T.PerspectiveCamera(),
    world = new T.Scene(),
    cast = new Map();
  camera.position.set(0, 1, 8);
  for (const q of [a, b]) {
    const lamp = new T.Group();
    world.add(lamp);
    lamp.position.set(q.x, 1, q.z);
    lamp.lookAt(q === a ? new T.Vector3(0, 1, 2) : new T.Vector3(4, 1, 7));
    cast.set(q.role, { litLamp: lamp, scene: {} });
  }
  const update = observerLight(world, 1, true);
  assert.equal(update(s, p, cast), b.id);
  assert.equal(update(s, p, cast, p, camera), a.id);
  enemy.x = 10;
  enemy.z = 7;
  assert.equal(update(s, p, cast, p, camera), a.id);
  assert.ok(cast.get(a.role).scene.lampFrustum);
  a.hidden = 0;
  assert.equal(update(s, p, cast, p, camera), b.id);
  assert.equal(cast.get(a.role).scene.lampFrustum, null);
  b.light = false;
  assert.equal(update(s, p, cast, p, camera), undefined);
});
import { closeLight } from "../src/engine/closeLight.js";
test("Lite holds an approaching crossing beam and releases on loss of power", () => {
  const s = start([1, 2, 3, 4]),
    [enemy, a, p, b] = s.players;
  Object.assign(p, { x: 0, z: 8 });
  Object.assign(a, { x: -1.75, z: 6.35, light: true });
  Object.assign(b, { x: 1.35, z: 7.35, light: true });
  enemy.light = false;
  const camera = new T.PerspectiveCamera(),
    world = new T.Scene(),
    cast = new Map();
  camera.position.set(0, 1, 8);
  for (const q of [a, b]) {
    const lamp = new T.Group();
    world.add(lamp);
    lamp.position.set(q.x, 1, q.z);
    lamp.lookAt(5, 1, 7.35);
    cast.set(q.role, { litLamp: lamp, scene: {} });
  }
  const update = observerLight(world, 1, true);
  for (let i = 0; i <= 48; i++) {
    cast.get(a.role).litLamp.lookAt(0, 1, 2 + i * 0.09);
    assert.equal(update(s, p, cast, p, camera), a.id);
  }
  a.battery = 0;
  assert.equal(update(s, p, cast, p, camera), b.id);
  a.battery = 100;
  assert.equal(update(s, p, cast, p, camera), a.id);
  cast.get(a.role).litLamp.lookAt(-6, 1, 6.35);
  assert.equal(update(s, p, cast, p, camera), b.id);
});
test("actor spotlight limit preserves skin hooks and shared materials", () => {
  const root = new T.Group(),
    mat = new T.MeshPhysicalMaterial();
  let calls = 0;
  mat.onBeforeCompile = function () {
    calls++;
    assert.equal(this, mat);
  };
  const key = mat.customProgramCacheKey();
  root.add(new T.Mesh(undefined, mat), new T.Mesh(undefined, mat));
  const original = T.ShaderChunk.lights_pars_begin;
  closeLight(root);
  const shader = { fragmentShader: "#include <lights_pars_begin>" };
  mat.onBeforeCompile(shader, {});
  assert.equal(calls, 1);
  assert.match(shader.fragmentShader, /max\(lightDistance, 2\.2\)/);
  assert.notEqual(mat.customProgramCacheKey(), key);
  assert.equal(T.ShaderChunk.lights_pars_begin, original);
});
