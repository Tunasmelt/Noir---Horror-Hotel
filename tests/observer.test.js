import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { start } from "../shared/match.js";
import { observerLight } from "../src/engine/observerLight.js";
test("observer beam honours shadows, lamp orientation, stable ownership and stow", () => {
  const s = start([0, 1, 2]),
    [p, a, b] = s.players;
  const scene = new T.Scene(),
    cast = new Map(),
    update = observerLight(scene);
  Object.assign(p, { x: 0, z: 5 });
  for (const [i, q] of [a, b].entries()) {
    Object.assign(q, { x: 0, z: 3 - i, light: true });
    const torch = new T.Group();
    torch.position.set(q.x, 1, q.z);
    torch.rotation.y = Math.PI * 0.5;
    scene.add(torch);
    cast.set(q.role, { litLamp: torch });
  }
  const light = scene.getObjectByName("Field spill");
  assert.equal(update(s, p, cast), a.id);
  assert.ok(light.intensity > 0 && light.shadow.autoUpdate && light.castShadow);
  assert.ok(
    Math.abs(light.position.x - 0.17) < 1e-6 && light.target.position.x > 5,
  );
  b.z = 3.2;
  assert.equal(update(s, p, cast), a.id);
  b.z = 4;
  assert.equal(update(s, p, cast), b.id);
  b.hidden = 0;
  assert.equal(update(s, p, cast), a.id);
  a.vault = {};
  assert.equal(update(s, p, cast), undefined);
  assert.equal(light.intensity, 0);
  assert.equal(light.shadow.autoUpdate, false);
  Object.assign(a, { vault: null, x: -6, z: 5 });
  assert.equal(update(s, p, cast), undefined);
});
import { lightState, stormClock } from "../src/engine/lighting.js";
test("untimed practice cannot pin the hotel in a perpetual flash", () => {
  const s = { time: 900, practiceClock: true },
    eye = { x: 0, z: 0 };
  const sky = (t, reduced = false) =>
    lightState(eye, false, t, stormClock(s, t), reduced).sky;
  assert.ok(sky(7) > sky(0));
  assert.equal(sky(7, true), sky(0, true));
  assert.equal(sky(7), sky(25));
  assert.equal(stormClock({ time: 843 }, 2.5), 843);
});
import { handoff } from "../src/engine/handoff.js";
test("observers see only the winning hand lift and stow the awarded object", () => {
  const move = handoff(),
    root = new T.Group();
  for (const name of ["HandR", "Middle2R"]) {
    const joint = new T.Group();
    joint.name = name;
    joint.position.set(1, 1, 1);
    root.add(joint);
  }
  for (const cell of [true, false]) {
    const mesh = new T.Group();
    mesh.visible = false;
    const q = {
      yaw: 0.3,
      gesture: { kind: "collect", remaining: 0.27, collected: false },
    };
    move(mesh, q, root, cell);
    assert.ok(!mesh.visible);
    q.gesture.collected = true;
    move(mesh, q, root, cell);
    assert.ok(mesh.visible);
    const grip = new T.Vector3(
      cell ? -0.078 : -0.192,
      cell ? 0.116 : 0.248,
      cell ? 0.054 : 0.027,
    );
    assert.ok(
      mesh.localToWorld(grip).distanceTo(new T.Vector3(1, 1, 1)) < 0.00001,
    );
    mesh.visible = false;
    q.gesture.remaining = 0.01;
    move(mesh, q, root, cell);
    assert.ok(!mesh.visible);
  }
});
