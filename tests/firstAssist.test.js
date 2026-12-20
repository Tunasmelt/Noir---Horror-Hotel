import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadCast, roles } from "./castFixture.js";
import { bindHands } from "../src/engine/viewRig.js";
import { animateCast } from "../src/engine/actors.js";
import {
  assistView,
  assistFrame,
  assistPoints,
  incomingGrip,
} from "../src/engine/firstAssist.js";
import { flashlight } from "../src/engine/flashlight.js";
import { durations } from "../shared/gestures.js";
import { start, action, resolve } from "../shared/match.js";
import { lamp } from "../shared/battery.js";

test("both middle joints reach the independently projected shoulders at capture and rescue", async () => {
  let count = 0,
    maxPixels = 0;
  for (const lite of [true, false])
    for (const [index, role] of roles.entries()) {
      const { scene, bones } = await loadCast(
        role,
        lite ? "hands-lite" : "hands",
      );
      const arms = [{ g: new T.Group() }, { g: new T.Group() }];
      const update = bindHands(scene, arms, role, true);
      const patient = roles[(index + 1) % 5];
      const b = animateCast(
        patient,
        await loadCast(patient, lite ? "lite" : "models"),
        lite,
      );
      const hunter = role === "Silencer";
      for (const yaw of [0, Math.PI / 2, Math.PI])
        for (const distance of [0.8, 1.12, 1.4]) {
          const a = {
            id: 1,
            x: 0,
            z: 0,
            yaw: 0,
            hunter,
            gesture: {
              kind: "assist",
              partner: 2,
              remaining: durations.assist - (hunter ? 0.32 : 0.4),
            },
          };
          const p = { id: 2, x: 0.14, z: -distance, yaw, caught: !hunter };
          b.scene.position.set(p.x, 0, p.z);
          b.scene.rotation.y = Math.PI + yaw;
          for (let n = 0; n < 8; n++)
            b.play(hunter ? "Idle" : "Captured", 0.04, p);
          const point = b.grip(a);
          for (const [width, height] of [
            [1920, 1080],
            [393, 820],
          ])
            for (const reduced of [true, false])
              for (const turn of [0, 0.18, -0.18]) {
                const aspect = width / height,
                  world = new T.PerspectiveCamera(75, aspect, 0.05, 55),
                  view = new T.PerspectiveCamera(58, aspect, 0.01, 3);
                world.position.y = 1.62 - assistView()(a, 0.04, reduced).drop;
                world.rotation.set(hunter ? -0.24 : -0.54, turn, 0, "YXZ");
                world.updateMatrixWorld();
                const f = assistFrame(
                  a,
                  assistPoints(world, point),
                  update.assist,
                  aspect,
                );
                assert.equal(f.contact, 1);
                arms[0].g.position.copy(f.wrist);
                arms[0].g.quaternion.copy(f.rotation);
                update(f.contact, f.curl, 0, 0, undefined, f);
                for (const [side, sign] of [
                  ["R", 1],
                  ["L", -1],
                ]) {
                  const expected = new T.Vector3(
                    point.x + sign * point.lateral.x,
                    point.y,
                    point.z + sign * point.lateral.z,
                  ).project(world);
                  if (Math.abs(expected.x) > 1 || Math.abs(expected.y) > 1)
                    continue;
                  const pad = bones["Middle2" + side]
                    .getWorldPosition(new T.Vector3())
                    .project(view);
                  count++;
                  maxPixels = Math.max(
                    maxPixels,
                    Math.hypot(
                      ((expected.x - pad.x) * width) / 2,
                      ((expected.y - pad.y) * height) / 2,
                    ),
                  );
                }
              }
        }
    }
  console.log({ count, maxPixels });
  assert.ok(count > 1600 && maxPixels < 1);
});
test("an interrupted rescue unwinds the bend without moving the player or awarding a rescue", () => {
  const s = start([0, 1, 2]),
    [hunter, p, a] = s.players;
  Object.assign(hunter, { x: 0, z: -8 });
  Object.assign(p, { x: 0, z: 4.88, caught: true });
  Object.assign(a, { x: 0, z: 6, yaw: 0 });
  const view = assistView();
  action(s, a)[1]();
  resolve(s, 0.36);
  assert.equal(view(a, 0.04, false).drop, 0.31);
  assert.equal(assistView()(a, 0.04, true).drop, 0);
  p.z -= 1;
  resolve(s, 0.04);
  assert.equal(a.gesture, undefined);
  assert.ok(view(a, 0.04, false).drop > 0.2);
  assert.equal(view(a, 0.22, false).drop, 0);
  assert.deepEqual([a.x, a.z, p.caught, p.rescues || 0], [0, 6, true, 0]);
});
test("assistants stow their light, automatic returns skip the switch and manual input survives recovery", () => {
  for (const hunter of [false, true])
    for (const requested of [true, false]) {
      const aim = flashlight(),
        p = { hunter, light: requested };
      const sample = () => {
        lamp(p, requested, 0.04);
        return aim(p, 0, 0, 0.04, { bob: 0, sway: 0 });
      };
      sample();
      p.gesture = { kind: "assist", partner: 0 };
      assert.equal(sample().power, 0);
      delete p.gesture;
      assert.equal(sample().press, 0);
      assert.equal(p.light, requested);
      p.caught = true;
      assert.equal(sample().power, 0);
      p.caught = false;
      p.reaction = { capture: false, age: 0 };
      assert.equal(sample().press, 0);
      p.reaction.age = 0.16;
      sample();
      lamp(p, !requested, 0.04);
      assert.ok(aim(p, 0, 0, 0.04, { bob: 0, sway: 0 }).press > 0);
    }
});
test("incoming hands straddle the receiver as they stand and reduced motion preserves aim", () => {
  const p = { id: 1, x: 0, z: 0, reaction: { age: 0.24, capture: false } };
  const a = { x: 0.15, z: 1.12 };
  const low = incomingGrip(p, a, 0.91),
    high = incomingGrip(p, a, 1.62);
  assert.ok(Math.abs(high.y - low.y - 0.71) < 1e-6);
  assert.ok(Math.abs(Math.hypot(low.lateral.x, low.lateral.z) - 0.167) < 1e-6);
  assert.equal(assistView()(p, 0.04, true).pitch, 0);
  assert.ok(assistView()(p, 0.04, false).pitch > 0);
});
