import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadCast, roles } from "./castFixture.js";
import { observerGesture, animateCast } from "../src/engine/actors.js";
import { start, action, resolve } from "../shared/match.js";
import { handoff } from "../src/engine/handoff.js";
function place(p, cell) {
  Object.assign(p, {
    x: cell ? -42.57 : -11,
    z: cell ? -3.36 : 3.16,
    yaw: 0,
    pitch: -0.46,
    battery: 12,
  });
}
for (const cell of [true, false]) {
  test(
    (cell ? "cell" : "record") + " stale offers and interrupted reaches",
    () => {
      for (const stop of [
        { z: 9 },
        { caught: true },
        { hidden: 2 },
        { yaw: Math.PI },
        { vault: {} },
      ]) {
        const s = start([1, 2, 3]),
          [, p, q] = s.players;
        place(p, cell);
        place(q, cell);
        const a = action(s, p),
          b = action(s, q);
        assert.equal(a[0], cell ? "Take battery" : "Collect record");
        a[1]();
        b[1]();
        assert.ok(!q.gesture);
        resolve(s, 0.16);
        Object.assign(p, stop);
        resolve(s, 0.18);
        assert.ok(!p.gesture);
        assert.equal(s.taken.length + s.found.length, 0);
        assert.equal(p.battery, 12);
        p.z = 9;
        action(s, q)[1]();
        for (let i = 0; i < 25; i++) resolve(s, 0.04);
        assert.equal(s.taken.length + s.found.length, 1);
        assert.equal(q.battery, cell ? 72 : 12);
      }
    },
  );
}
test("free hand meets the item, carries it to the coat and releases on every rig", async () => {
  let gap = 0,
    coat = 0;
  for (const role of roles)
    for (const lite of [true, false]) {
      const cast = await loadCast(role, lite ? "lite" : "models"),
        actor = animateCast(role, cast, lite);
      const pos = (name) => cast.bones[name].getWorldPosition(new T.Vector3());
      for (const cell of [true, false]) {
        const s = start([1, 2]),
          p = s.players[1];
        place(p, cell);
        p.role = role;
        actor.scene.position.set(p.x, 0, p.z);
        actor.scene.rotation.y = Math.PI;
        const mesh = new T.Object3D(),
          carry = handoff();
        for (let i = -3; i <= 22; i++) {
          if (i === 0) action(s, p)[1]();
          actor.play("Idle", 0.04, p, null, lite);
          const pose = observerGesture(p);
          mesh.visible = false;
          carry(mesh, p, actor.scene, cell);
          assert.equal(mesh.visible, i >= 9 && i <= 19);
          if (i === 8) {
            gap = Math.max(gap, pos("Middle2R").distanceTo(p.gesture.target));
            assert.ok(pose.grip > 0.6);
          }
          if (i >= 10 && i <= 17) {
            const offset = cell
              ? [-0.078, 0.116, 0.054]
              : [-0.192, 0.248, 0.027];
            const grip = mesh.localToWorld(new T.Vector3(...offset));
            assert.ok(
              grip.distanceTo(pos("HandR").lerp(pos("Middle2R"), 0.76)) < 1e-5,
            );
          }
          if (i === 17)
            coat = Math.max(coat, pos("Middle2R").distanceTo(pos("Hips")));
          if (i >= 21) assert.equal(pose.grip, 0);
          resolve(s, 0.04);
        }
      }
    }
  console.log({ gap, coat });
  assert.ok(gap < 0.035 && coat < 0.42);
});
