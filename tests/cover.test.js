import test from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { hiding } from "../shared/world.js";
import { coverPose } from "../shared/cover.js";
import { lit } from "../shared/battery.js";
for (const [i, h] of hiding.entries()) {
  test(
    "spot " + i + " has reversible entry, a concealed hold and a reserved exit",
    () => {
      const s = start([1, 2, 3]),
        [, p, q] = s.players,
        bed = h.name === "bed";
      Object.assign(p, {
        x: h.x + (bed ? (h.exit ?? 1)*0.8 : 0),
        z: h.z + (bed ? 0 : 0.84),
        yaw: bed ? (h.exit ?? 1)*Math.PI / 2 : 0,
      });
      Object.assign(q, { x: p.x, z: p.z });
      action(s, p)[1]();
      assert.ok(coverPose(p) && !lit(p));
      let previous = 0;
      for (let j = 0; j < 60; j++) {
        resolve(s, 0.02);
        const v = coverPose(p);
        if (!v) break;
        assert.ok(v.mix >= previous);
        if (v.bed && v.slide > 0.01) assert.ok(v.flat > 0.99);
        previous = v.mix;
      }
      assert.ok(!coverPose(p) && p.hidden === i);
      action(s, p)[1]();
      assert.equal(p.hidden, undefined);
      assert.ok(!action(s, q)?.[0].startsWith("Hide"));
      const [x, z] = [p.x, p.z];
      move(s, p, { x: 1, z: 0, yaw: 0, light: true }, 0.08);
      assert.deepEqual([p.x, p.z], [x, z]);
      assert.ok(!lit(p));
      resolve(s, 0.4);
      assert.ok(coverPose(p).mix > 0);
      resolve(s, 0.7);
      assert.ok(!p.cover && action(s, p)?.[0].startsWith("Hide"));
    },
  );
}
test("searching a wardrobe is interrupted when the hunter steps away", () => {
  const s = start([0, 1]),
    [h, p] = s.players;
  for (const q of [h, p]) Object.assign(q, { x: -5.47, z: 2.42, yaw: 0 });
  action(s, p)[1]();
  resolve(s, 1);
  action(s, h)[1]();
  resolve(s, 0.15);
  h.z = 4;
  resolve(s, 0.25);
  assert.ok(!p.caught && p.hidden === 2);
  h.z = 2.42;
  action(s, h)[1]();
  resolve(s, 0.35);
  assert.ok(p.caught && p.cover && !p.cover.entering);
});
import { Vector3 } from "three";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
test("entry and return keep investigator joints above the carpet under the bed", async () => {
  for (const lite of [false, true])
    for (const role of roles.slice(0, 5)) {
      const rig = await loadCast(role, lite ? "lite" : "models"),
        actor = animateCast(role, rig, lite);
      const p = {
        role,
        motion: "Idle",
        x: -8.93,
        z: 6.39,
        yaw: Math.PI / 2,
        cover: {
          duration: 1,
          from: 0,
          entering: true,
          spot: hiding.findIndex((h) => h.name === "bed"),
          yaw: 1.57,
        },
      };
      for (let i = 0; i <= 100; i++) {
        p.cover.age = 1 - Math.abs(i - 50) / 50;
        p.sheltering = coverPose(p);
        actor.scene.rotation.y = p.sheltering.yaw + Math.PI;
        actor.scene.position.set(p.sheltering.x, 0, p.sheltering.z);
        actor.play("Idle", 0.02, p, undefined, lite);
        for (const bone of [
          "HandL",
          "HandR",
          "FootL",
          "FootR",
          "ForearmL",
          "ForearmR",
          "ShinL",
          "ShinR",
          "Head",
        ]) {
          const y = rig.bones[bone].getWorldPosition(new Vector3()).y;
          assert.ok(y > 0.03, role + " " + i + " " + bone + " " + y);
          if (p.sheltering.slide > 0.05) assert.ok(y < 0.25);
        }
      }
    }
});
test("mid-entry search reverses the current path and clears the searcher's feet", () => {
  const s = start([0, 1, 2]),
    [hunter, p] = s.players;
  for (const q of [hunter, p]) Object.assign(q, { x: -5.47, z: 2.42, yaw: 0 });
  action(s, p)[1]();
  resolve(s, 0.16);
  action(s, hunter)[1]();
  resolve(s, 0.28);
  const before = coverPose(p);
  resolve(s, 0.04);
  const after = coverPose(p);
  assert.ok(p.caught && !p.cover.entering && p.hidden == null);
  assert.ok(Math.abs(after.t - before.t - 0.05) < 1e-7);
  resolve(s, 1);
  assert.ok(!p.cover && Math.hypot(p.x - hunter.x, p.z - hunter.z) >= 0.6);
});
