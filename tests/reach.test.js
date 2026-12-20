import { views } from "../src/views.js";
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { scenario } from "../tools/witness-scene.js";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";
import { aimPoint, doorFraction, returnPoint } from "../shared/props.js";
import { gesture } from "../shared/gestures.js";
import { blocked, visible } from "../shared/world.js";
import { action, resolve, start } from "../shared/match.js";
test("door return catches on both sides engage before the panel swings", () => {
  for (const side of [-1, 1]) {
    const s = start([0, 1]),
      p = s.players[1];
    Object.assign(p, { x: -4 + side, z: 5 });
    s.open[1] = true;
    assert.equal(action(s, p)[0], "Close door");
    action(s, p)[1]();
    const initial = returnPoint(1, side);
    assert.deepEqual(aimPoint(s, p), initial);
    resolve(s, 0.27);
    assert.equal(gesture(p).point, 1);
    assert.ok(Math.abs(aimPoint(s, p).x - initial.x) > 0.016);
    assert.equal(doorFraction(s, 1), 1);
    resolve(s, 0.48);
    if (side === -1) {
      assert.ok(s.swings[1].blocked);
      p.x = -7;
      resolve(s, 0.75);
    }
    assert.equal(doorFraction(s, 1), 0);
  }
});
test("standing control reaches stay within hand depth, with clear flashlight origins on both tiers", async () => {
  for (const role of roles)
    for (const lite of [false, true]) {
      const cast = await loadCast(role, lite ? "lite" : "models"),
        a = animateCast(role, cast, lite),
        sync = fieldLamp(a.scene);
      let max = 0;
      for (const i of [
        20,
        21,
        22,
        23,
        24,
        25,
        26,
        27,
        28,
        29,
        30,
        35,
        36,
        "Staff passage",
        "Security shutter",
        "Gallery lights",
        "Linen camera",
        "Kitchen extractor",
        "Washer",
      ]) {
        const { s, label } = typeof i === "string" ? housePose(i) : scenario(i),
          q = s.players[1],
          target = aimPoint(s, q);
        q.role = role;
        q.gesture.target = target;
        a.scene.position.set(q.x, 0, q.z);
        a.scene.rotation.y = Math.PI + q.yaw;
        const reduced = lite;
        a.play("Idle", 0.04, q, null, reduced);
        const torch = sync(q, 0, reduced, s);
        const src = torch
          .getWorldPosition(new T.Vector3())
          .addScaledVector(
            torch.getWorldDirection(new T.Vector3()),
            0.17 * a.scene.scale.x,
          );
        assert.ok(
          !blocked(s, src.x, src.z, 0.012) && visible(s, q, src),
          role + " " + label + " buried light",
        );
        if (q.gesture.collected) continue;
        const pose = gesture(q);
        assert.ok(pose.reach > 0.99, label);
        const pad = cast.bones[
          pose.point ? "Index3R" : "Middle2R"
        ].getWorldPosition(new T.Vector3());
        const distance = pad.distanceTo(
          new T.Vector3(target.x, target.y, target.z),
        );
        max = Math.max(distance, max);
        assert.ok(distance < 0.036, role + " " + label + " " + distance);
      }
      console.log(
        role,
        lite ? "Lite" : "Full",
        "maximum sampled joint gap",
        Math.round(max * 1000),
        "mm",
      );
    }
});
function housePose(label) {
  const s = start([0, 1]),
    p = s.players[1];
  const [, x, z, yaw, pitch] = views.find(([n]) => n === label);
  Object.assign(p, { x, z, yaw, pitch });
  action(s, p)[1]();
  resolve(s, 0.32);
  return { s, label };
}
