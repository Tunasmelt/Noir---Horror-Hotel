import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadCast, roles } from "./castFixture.js";
import { bindHands } from "../src/engine/viewRig.js";
import { braceHands } from "../src/engine/firstVault.js";
import { coverStow, floorBrace, searchView } from "../src/engine/firstCover.js";
import { flashlight } from "../src/engine/flashlight.js";
import { conceal } from "../shared/conceal.js";
import { hiding } from "../shared/world.js";
import { changeCover } from "../shared/cover.js";
import { durations } from "../shared/gestures.js";
test("eight exits keep the lamp stowed and suppress automatic switch presses", () => {
  for (const [spot, h] of hiding.entries()) {
    const p = { ...h, yaw: 0, light: true };
    const aim = flashlight(),
      sample = () => aim(p, 0, 0, 0.04, { sway: 0, bob: 0 });
    assert.ok(sample().on);
    changeCover(p, spot, true);
    p.cover.age = 0.25;
    assert.equal(coverStow(p), 1);
    assert.equal(sample().power, 0);
    delete p.cover;
    assert.equal(coverStow(p), 1);
    assert.equal(sample().press, 0);
    delete p.hidden;
    p.light = true;
    assert.equal(sample().press, 0);
    p.light = false;
    assert.ok(sample().press > 0);
  }
});
test("turn direction stays continuous while moving past the hidden look limit", () => {
  const p = { ...hiding[2], yaw: 0 };
  changeCover(p, 2, true);
  p.cover.age = 0.48;
  const look = conceal();
  const a = look(p, -0.84, 0, 0.02),
    b = look(p, -0.86, 0, 0.02);
  assert.ok(Math.abs(a.yaw - b.yaw) < 0.03);
});
test("low search recovers after interruption and respects reduced motion", () => {
  const p = { gesture: { searchSpot: 3, remaining: durations.search - 0.34 } };
  const f = searchView();
  assert.equal(f(p, 0.04, false), 1);
  delete p.gesture;
  assert.ok(f(p, 0.04, false) > 0.7);
  assert.equal(f(p, 0.24, false), 0);
  p.gesture = { searchSpot: 3, remaining: 0.48 };
  assert.equal(f(p, 0.04, true), 0);
  p.gesture.searchSpot = 2;
  assert.equal(f(p, 0.04, false), 0);
});
test("bed contact across both orientations, all rigs, qualities and screen shapes", async () => {
  let count = 0,
    maxPixels = 0;
  for (const role of roles)
    for (const folder of ["hands", "hands-lite"]) {
      const { scene, bones } = await loadCast(role, folder);
      const arms = [{ g: new T.Group() }, { g: new T.Group() }];
      const update = bindHands(scene, arms, role, true);
      for (const [width, height] of [
        [1920, 1080],
        [393, 820],
      ])
        for (const spot of [1, 3, 4, 5])
          for (const age of [0.56, 0.6, 0.65]) {
            const h = hiding[spot],
              side = h.exit ?? 1;
            const p = {
              x: h.x + 0.92 * side,
              z: h.z,
              yaw: (side * Math.PI) / 2,
            };
            changeCover(p, spot, true);
            p.cover.age = age;
            const c = conceal()(p, p.yaw, -0.74, 0.05);
            const aspect = width / height;
            const world = new T.PerspectiveCamera(75, aspect, 0.05, 55),
              view = new T.PerspectiveCamera(58, aspect, 0.01, 3);
            world.position.set(p.x + (c.x - p.x) * c.slide, c.height, p.z);
            world.rotation.set(c.pitch, c.yaw, 0, "YXZ");
            world.updateMatrixWorld();
            const v = floorBrace(p, world, false);
            assert.equal(v.load, 1);
            assert.equal(floorBrace(p, world, true), undefined);
            const frame = braceHands(
              v,
              arms[0].g,
              arms[1].g,
              update.plant,
              aspect,
            );
            update(v.load, 0, 0, 0, undefined, frame);
            for (const [key, sign] of [
              ["R", -1],
              ["L", 1],
            ]) {
              const expected = new T.Vector3(
                p.x + 0.41 * side,
                0.035,
                p.z + side * sign * 0.125,
              ).project(world);
              const pad = bones["Middle2" + key]
                .getWorldPosition(new T.Vector3())
                .project(view);
              if (Math.abs(expected.x) > 1 || Math.abs(expected.y) > 1)
                continue;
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
  console.log({ count, maxPixels });
  assert.ok(count > 400 && maxPixels < 1);
});
