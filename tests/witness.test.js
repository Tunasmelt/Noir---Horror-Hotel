import assert from "node:assert/strict";
import { test } from "node:test";
import { snapshots } from "../shared/snapshots.js";
import { start } from "../shared/match.js";
import { loadCast, roles } from "./castFixture.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";
import { animateCast } from "../src/engine/actors.js";
import * as T from "three";
test("observers interpolate gaze and lean while the remote pickup tracks the award", () => {
  const h = snapshots(0),
    a = start([0, 1]),
    q = a.players[1];
  Object.assign(q, {
    pitch: -0.4,
    lean: -1,
    gesture: { seq: 3, kind: "collect", record: 1, remaining: 0.46 },
  });
  const b = structuredClone(a);
  b.time -= 0.04;
  const r = b.players[1];
  r.pitch = 0.2;
  r.lean = 1;
  r.gesture.remaining = 0.42;
  r.gesture.collected = true;
  h.push(a, 0);
  h.push(b, 40);
  const shown = h.read(20, b, 0).players[1];
  assert.ok(
    Math.abs(shown.pitch + 0.1) < 1e-6 &&
      Math.abs(shown.gesture.remaining - 0.42) < 1e-6,
  );
  assert.equal(shown.lean, 0);
  assert.ok(shown.gesture.collected);
  assert.equal(h.read(20, b, 1).players[1], r);
  r.gesture.seq++;
  assert.equal(h.read(20, b, 0).players[1].gesture.remaining, 0.42);
  delete r.gesture;
  assert.equal(h.read(20, b, 0).players[1].gesture, undefined);
});
test("remote brass torch tracks the right hand and view on every rig and stows on capture or vault", async () => {
  for (const role of roles) {
    const a = animateCast(role, await loadCast(role)),
      sync = fieldLamp(a.scene);
    const p = {
      x: 0,
      z: 0,
      yaw: 0.27,
      pitch: -0.5,
      light: true,
      motion: "Idle",
      stride: 0,
    };
    a.scene.rotation.y = Math.PI + p.yaw;
    a.play("Idle", 0.04, p);
    sync(p);
    const lamp = a.scene.getObjectByName("Field lamp"),
      lens = a.scene.getObjectByName("Lamp lens");
    assert.ok(lamp.visible && lens.material.emissiveIntensity > 0);
    const forward = lamp.getWorldDirection(new T.Vector3());
    assert.ok(Math.abs(forward.y - Math.sin(p.pitch)) < 1e-5);
    assert.ok(
      lamp
        .getWorldPosition(new T.Vector3())
        .distanceTo(
          a.scene.getObjectByName("HandL").getWorldPosition(new T.Vector3()),
        ) < 0.13,
    );
    p.light = false;
    sync(p);
    assert.equal(lens.material.emissiveIntensity, 0);
    p.caught = true;
    sync(p);
    assert.ok(!lamp.visible);
    p.caught = false;
    p.vault = {};
    sync(p);
    assert.ok(!lamp.visible);
  }
});
test("unrelated remote gestures still interpolate between packets", () => {
  const h = snapshots(0), a = start([0, 1]);
  a.players[1].gesture = { seq: 3, kind: "search", remaining: 0.46 };
  const b = structuredClone(a);
  b.time -= 0.04;
  b.players[1].gesture.remaining = 0.42;
  h.push(a, 0);
  h.push(b, 40);
  const shown = h.read(20, b, 0).players[1];
  assert.ok(Math.abs(shown.gesture.remaining - 0.44) < 1e-6);
});
