import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { crawlView, crawlStep } from "../src/engine/crawl.js";
import { flashlight } from "../src/engine/flashlight.js";
import { start, resolve } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { captureState } from "../shared/partner.js";
test("remote crawling joints stay above the carpet through a stride and a stop", async () => {
  const minima = {};
  let count = 0;
  for (const role of roles.slice(0, 5))
    for (const lite of [true, false]) {
      const rig = await loadCast(role, lite ? "lite" : "models"),
        a = animateCast(role, rig, lite);
      const p = {
        x: 0,
        z: 5,
        yaw: 0.4,
        motion: "Crawl",
        injured: 18,
        low: true,
      };
      a.scene.rotation.y = Math.PI + p.yaw;
      for (let i = -30; i < 60; i++) {
        p.stride = Math.min(39, i) / 20;
        if (i >= 40) p.motion = "Prone";
        a.play(p.motion, 0.04, p);
        if (i < 0) continue;
        for (const k of [
          "Hand",
          "Middle2",
          "Index3",
          "Middle3",
          "Ring3",
          "Little3",
          "Shin",
          "Foot",
        ])
          for (const side of ["R", "L"]) {
            const y = rig.bones[k + side].getWorldPosition(new Vector3()).y;
            minima[k] = Math.min(minima[k] ?? 1, y);
            count++;
          }
      }
    }
  console.log({ count, minima });
  assert.ok(Object.values(minima).every((y) => y > 0));
});
test("stance holds over straight travel while the free hand lifts", () => {
  const p = { x: 0, z: 5, stride: 0 };
  const a = crawlStep(p, -1, 1);
  p.z -= 0.22;
  p.stride = 0.5;
  assert.ok(Math.abs(crawlStep(p, -1, 1).offset + 0.22 - a.offset) < 1e-6);
  assert.equal(crawlStep(p, -1, 1).lift, 0);
  assert.ok(crawlStep(p, 1, 1).lift > 0.08);
});
test("rescue, crawl, turn in place, rise and expiry preserve torch intent and movement limits", () => {
  for (const reduced of [false, true])
    for (const light of [false, true]) {
      const s = start([0, 1]),
        p = s.players[1],
        aim = flashlight(),
        view = crawlView(),
        camera = new PerspectiveCamera(75, 393 / 820, 0.05, 50);
      Object.assign(p, { x: 0, z: 6, caught: true });
      captureState(p, false);
      for (let i = 0; i < 75; i++) {
        const low = i >= 12 && i < 50,
          yaw = i >= 30 ? 0.3 : 0;
        move(
          s,
          p,
          { yaw, x: 0, z: i < 30 ? -1 : 0, low, run: true, light },
          0.04,
        );
        camera.position.set(p.x, low ? 0.49 : 1.62, p.z);
        camera.rotation.set(-0.35, yaw, 0, "YXZ");
        const hands = view(p, camera, 0.04, reduced);
        const beam = aim(p, yaw, 0, 0.04, { sway: 0, bob: 0 }, reduced);
        assert.equal(beam.on, light && !low);
        assert.equal(beam.press, 0);
        assert.notEqual(p.motion, "Sprint");
        if (i >= 20 && i < 50) {
          assert.equal(hands.load, 1);
          assert.ok(hands.left.x < hands.right.x);
          if (reduced) assert.ok(Math.abs(hands.left.y - hands.right.y) < 1e-6);
        }
        if (i > 56) assert.equal(hands, undefined);
        resolve(s, 0.04);
      }
      resolve(s, 18);
      move(s, p, { x: 0, z: -1, yaw: 0, run: true, light }, 0.04);
      assert.equal(p.motion, "Sprint");
    }
});

test("observer gaze follows the beam again within 400 ms of rising", async () => {
  for (const lite of [true, false]) {
    const rig = await loadCast("Medic", lite ? "lite" : "models");
    const actor = animateCast("Medic", rig, lite);
    const p = { x: 0, z: 5, yaw: 0, stride: 0, motion: "Prone", light: false };
    for (let i = 0; i < 20; i++) actor.play(p.motion, 0.04, p);
    Object.assign(p, { motion: "Idle", light: true, pitch: -0.65 });
    for (let i = 0; i < 10; i++) actor.play(p.motion, 0.04, p);
    const down = rig.bones.Head.rotation.x;
    p.pitch = 0.65;
    for (let i = 0; i < 10; i++) actor.play(p.motion, 0.04, p);
    assert.ok(down - rig.bones.Head.rotation.x > 0.25);
  }
});
