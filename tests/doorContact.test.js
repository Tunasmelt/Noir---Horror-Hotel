import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { start, action, resolve } from "../shared/match.js";
import { aimPoint, doorFraction, doors, panelHit } from "../shared/props.js";
import { clearance } from "../src/engine/handling.js";
import { gripFrame, setContact } from "../src/engine/grip.js";
import { bindHands } from "../src/engine/viewRig.js";
import { roles, loadCast } from "./castFixture.js";
test("both sides of every lever and return keep their projected pad on target", async () => {
  let count = 0,
    max = 0;
  for (const role of roles)
    for (const lite of [true, false]) {
      const { scene } = await loadCast(role, lite ? "hands-lite" : "hands");
      const hand = bindHands(
        scene,
        [{ g: new T.Group() }, { g: new T.Group() }],
        role,
        lite,
      );
      for (const [door, [x, z]] of doors.entries())
        for (const side of [-1, 1])
          for (const close of [false, true]) {
            const s = start([1, 2]),
              [h, p] = s.players;
            h.x = -10;
            h.z = -8;
            s.open[door] = close;
            Object.assign(p, {
              x: x + side * 1.08,
              z: z + (door === 2 ? -0.52 : 0.52),
            });
            const option = action(s, p);
            assert.equal(option?.[0], close ? "Close door" : "Open door");
            option[1]();
            resolve(s, 0.28);
            const target = aimPoint(s, p);
            for (const [w, height] of [
              [640, 360],
              [393, 820],
            ]) {
              const cam = new T.PerspectiveCamera(75, w / height, 0.05, 55);
              cam.position.set(p.x, 1.62, p.z);
              cam.rotation.set(
                -0.56,
                (side * Math.PI) / 2 +
                  (close ? side * (door === 2 ? -0.52 : 0.52) : 0),
                0,
                "YXZ",
              );
              cam.updateMatrixWorld();
              const pose = {};
              setContact(p, pose, cam, target, null, s);
              const f = gripFrame(
                p,
                pose,
                cam.aspect,
                hand.pad,
                hand.index,
                hand.wrap,
              );
              assert.equal(f.contact, 1);
              if (!close)
                assert.ok(pose.leverRoll * side * (door === 2 ? -1 : 1) < 0);
              const wrist = f.wrist.clone();
              wrist.x = T.MathUtils.clamp(
                wrist.x,
                -0.295 * cam.aspect,
                0.26 * cam.aspect,
              );
              wrist.y = T.MathUtils.clamp(wrist.y, -0.54, 0.19);
              const at = wrist
                .add(f.pad.clone().applyQuaternion(f.rotation))
                .project(new T.PerspectiveCamera(58, cam.aspect, 0.01, 55));
              const targetScreen = new T.Vector3(
                target.x,
                target.y,
                target.z,
              ).project(cam);
              const err = Math.hypot(
                ((at.x - targetScreen.x) * w) / 2,
                ((at.y - targetScreen.y) * height) / 2,
              );
              max = Math.max(err, max);
              count++;
            }
          }
    }
  console.log("Grip projections", count, "maximum error in pixels", max);
  assert.ok(max < 0.01);
});
function kitchen() {
  const s = start([1, 2, 3]),
    [h, p, q] = s.players;
  Object.assign(h, { x: -8, z: 5 });
  Object.assign(p, { x: 3, z: 5 });
  Object.assign(q, { x: 5, z: 5 });
  return { s, p, q };
}
test("simultaneous uses reserve one latch and pause safely at an opposing player", () => {
  const { s, p, q } = kitchen();
  const first = action(s, p),
    second = action(s, q);
  first[1]();
  second[1]();
  assert.equal(q.gesture?.door, undefined);
  assert.equal(action(s, q), undefined);
  assert.equal(s.swings[3].owner, p.id);
  for (let i = 0; i < 22; i++) {
    resolve(s, 0.04);
    assert.equal(panelHit(s, 3, q.x, q.z, 0.34), false);
  }
  assert.ok(s.swings[3].blocked);
  q.x = 7;
  resolve(s, 0.8);
  assert.equal(doorFraction(s, 3), 1);
  q.x = 4;
  assert.equal(action(s, p), undefined);
});
test("leaving before contact cancels opening or closing, a released latch continues", () => {
  for (const open of [false, true])
    for (const reason of [
      { x: 1 },
      { caught: true },
      { vault: {} },
      { out: true },
      { gesture: undefined },
    ]) {
      const { s, p, q } = kitchen();
      q.x = 8;
      s.open[3] = open;
      action(s, p)[1]();
      resolve(s, 0.16);
      Object.assign(p, reason);
      resolve(s, 0.08);
      assert.equal(s.open[3], open);
      assert.equal(s.swings[3], undefined);
      assert.equal(p.gesture?.door, undefined);
    }
  const { s, p, q } = kitchen();
  q.x = 8;
  action(s, p)[1]();
  resolve(s, 0.24);
  p.x = 0;
  resolve(s, 0.8);
  assert.equal(doorFraction(s, 3), 1);
});
test("the torch anticipates a moving door and ignores a stalled prediction", () => {
  const { s, q } = kitchen();
  q.x = 5.9;
  s.open[3] = true;
  s.swings = { 3: { from: 0, duration: 0.7, remaining: 0.36 } };
  assert.ok(clearance(s, q, Math.PI / 2, 0) > 0.9);
  s.swings[3].remaining = 0.34;
  assert.ok(clearance(s, q, Math.PI / 2, 0) > 0.9);
  s.swings[3].blocked = true;
  assert.equal(clearance(s, q, Math.PI / 2, 0), 0);
});
