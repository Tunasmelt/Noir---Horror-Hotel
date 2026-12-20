import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";
import { start, action, resolve } from "../shared/match.js";
import { snapshots } from "../shared/snapshots.js";

function lane(capture = true, d = 1.12) {
  const s = start([0, 1, 2, 3]),
    [h, b, c, r] = s.players;
  const a = capture ? h : c;
  Object.assign(b, { x: 0, z: 4.88, yaw: 0, caught: !capture });
  Object.assign(a, { x: 0, z: b.z + d, yaw: 0 });
  return { s, a, b, r };
}
test("a stale rescue offer cannot steal the target and interruption releases the claim", () => {
  const { s, a, b, r } = lane(false);
  Object.assign(r, { x: 0.4, z: 6, yaw: 0 });
  const use = action(s, a),
    other = action(s, r);
  use[1]();
  other[1]();
  assert.equal(r.gesture, undefined);
  resolve(s, 0.2);
  a.z += 1;
  resolve(s, 0.04);
  assert.equal(a.gesture, undefined);
  assert.ok(b.caught);
  action(s, r)[1]();
  resolve(s, 0.4);
  assert.equal(b.rescues, 1);
});
test("partner reaction and the observer clock agree through contact and release", () => {
  for (const capture of [true, false])
    for (const delay of [0, 40, 80, 120]) {
      const { s, a, b, r } = lane(capture),
        history = snapshots();
      for (let i = -4; i < 24; i++) {
        if (!i) action(s, a)[1]();
        const at = 500 + 40 * i + delay + ((i * 7) % 12),
          packet = structuredClone(s);
        history.push(packet, at);
        const frame = history.read(at + 8, packet, r.id);
        assert.deepEqual(frame.players[a.id].gesture, a.gesture);
        assert.equal(
          frame.players[b.id].caught,
          i >= (capture ? 8 : 10) ? capture : !capture,
        );
        resolve(s, 0.04);
      }
    }
});
test("two hands follow shoulder anchors while the lamp is stowed", async () => {
  for (const lite of [false, true]) {
    const rigs = await Promise.all(
      roles.map(async (role) => {
        const cast = await loadCast(role, lite ? "lite" : "models");
        const actor = animateCast(role, cast, lite);
        return {
          ...actor,
          lamp: fieldLamp(actor.scene),
          pos: (k) => cast.bones[k].getWorldPosition(new Vector3()),
        };
      }),
    );
    for (const capture of [true, false]) {
      for (const d of [0.75, 1.12, 1.35]) {
        let worst = 0,
          min = 5;
        for (let j = 0; j < 5; j++)
          for (const yaw of [0, Math.PI, Math.PI / 2]) {
            const { s, a, b } = lane(capture, d);
            b.yaw = yaw;
            const actor = rigs[capture ? 5 : j],
              patient = rigs[(j + 1) % 5];
            for (const [rig, p] of [
              [actor, a],
              [patient, b],
            ]) {
              rig.scene.position.set(p.x, 0, p.z);
              rig.scene.rotation.y = Math.PI + p.yaw;
            }
            for (let i = -10; i < 23; i++) {
              if (!i) action(s, a)[1]();
              patient.play(b.caught ? "Captured" : "Idle", 0.04, b);
              const target = patient.grip(a);
              const q = a.gesture
                ? { ...a, gesture: { ...a.gesture, target } }
                : a;
              actor.play("Idle", 0.04, q);
              actor.lamp(q, 0.04, false, s);
              assert.equal(
                actor.scene.getObjectByName("Field lamp").visible,
                !a.gesture,
              );
              if (a.gesture)
                assert.equal(
                  actor.scene.getObjectByName("Lamp lens").material
                    .emissiveIntensity,
                  0,
                );
              min = Math.min(
                min,
                actor.pos("Hips").distanceTo(patient.pos("Hips")),
              );
              if (i >= (capture ? 8 : 10) && i <= 12) {
                for (const k of [-1, 1]) {
                  const goal = new Vector3(
                    target.x + k * target.lateral.x,
                    target.y,
                    target.z + k * target.lateral.z,
                  );
                  const gap = actor
                    .pos(k === 1 ? "Middle2R" : "Middle2L")
                    .distanceTo(goal);
                  worst = Math.max(worst, gap);
                }
              }
              resolve(s, 0.04);
            }
          }
        console.log({ lite, capture, d, worst, min });
        assert.ok(worst < 0.015);
        assert.ok(min > 0.5);
      }
    }
  }
});
test("interrupted capture and rescue return the lamp without changing the partner", async () => {
  for (const capture of [true, false]) {
    const { s, a, b } = lane(capture);
    const actor = animateCast(a.role, await loadCast(a.role));
    const lamp = fieldLamp(actor.scene),
      torch = actor.scene.getObjectByName("Field lamp");
    action(s, a)[1]();
    resolve(s, 0.2);
    lamp(a, 0.04);
    assert.equal(torch.visible, false);
    b.z -= 1;
    resolve(s, 0.04);
    assert.equal(a.gesture, undefined);
    assert.equal(b.caught, !capture);
    lamp(a, 0.04);
    assert.ok(torch.visible);
    assert.ok(
      torch.getObjectByName("Lamp lens").material.emissiveIntensity > 0,
    );
  }
});
