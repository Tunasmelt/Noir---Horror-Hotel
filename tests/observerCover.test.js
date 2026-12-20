import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { start, action, resolve } from "../shared/match.js";
import { hiding } from "../shared/world.js";
import { aimPoint, fixtureFraction } from "../shared/props.js";
import { coverPose } from "../shared/cover.js";
import { snapshots } from "../shared/snapshots.js";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";
function setup(h) {
  const s = start([0, 1, 2]),
    [hunter, p, q] = s.players;
  const bed = h.name === "bed",
    side = h.exit ?? 1;
  Object.assign(p, {
    x: h.x + (bed ? 0.8 * side : 0),
    z: h.z + (bed ? 0 : 0.84),
    yaw: bed ? (side * Math.PI) / 2 : 0,
  });
  Object.assign(q, { x: p.x, z: p.z, yaw: p.yaw });
  Object.assign(hunter, {
    x: h.x + (bed ? 0.61 * side : 0.68),
    z: h.z + (bed ? 0.75 : 0.87),
    yaw: bed ? side * 0.68 : 0.68,
  });
  return { s, hunter, p, q };
}
test("all eight places reject stale claims and release interrupted searches", () => {
  for (const [i, h] of hiding.entries()) {
    const { s, hunter, p, q } = setup(h);
    const a = action(s, p),
      b = action(s, q);
    a[1]();
    b[1]();
    assert.equal(p.hidden, i);
    assert.equal(q.hidden, undefined);
    q.x = 0;
    q.z = 8;
    resolve(s, 1.04);
    action(s, hunter)[1]();
    resolve(s, 0.16);
    const x = hunter.x;
    hunter.x += 3;
    resolve(s, 0.16);
    assert.equal(hunter.gesture, undefined);
    assert.equal(p.hidden, i);
    assert.ok(!p.caught);
    hunter.x = x;
    action(s, hunter)[1]();
    resolve(s, 0.32);
    assert.ok(p.caught);
    assert.equal(p.captures, 1);
    for (let j = 0; j < 26; j++) {
      const c = coverPose(p);
      if (c && !c.bed && c.slide > 0.1 && c.slide < 0.9)
        assert.ok(fixtureFraction(s, "ward" + i) > 0.9);
      resolve(s, 0.04);
    }
    assert.ok(!p.cover);
    assert.equal(fixtureFraction(s, "ward" + i), 0);
  }
});
test("cover, handle and search stay together under delayed packets", () => {
  for (const h of hiding) {
    const { s, hunter, p, q } = setup(h);
    q.x = 0;
    q.z = 8;
    const buf = snapshots();
    for (let i = -3; i < 65; i++) {
      if (i === 0) action(s, p)[1]();
      if (i === 28) action(s, hunter)[1]();
      const packet = structuredClone(s),
        time = 1000 + 120 + 40 * i + ((i * 11) % 13);
      buf.push(packet, time);
      const [a, b] = buf.read(time + 5, packet, q.id).players;
      assert.deepEqual(b.cover, p.cover);
      assert.deepEqual(a.gesture, hunter.gesture);
      assert.equal(!!b.caught, i >= 36);
      resolve(s, 0.04);
    }
  }
});
test("forced exits keep the head above the floor and the lamp off", async () => {
  let min = Infinity,
    maxFlat = 0,
    maxGap = 0;
  for (const lite of [true, false]) {
    const sil = await loadCast("Silencer", lite ? "lite" : "models"),
      searcher = animateCast("Silencer", sil, lite);
    for (const role of roles.slice(0, 5)) {
      const rig = await loadCast(role, lite ? "lite" : "models"),
        actor = animateCast(role, rig, lite),
        lamp = fieldLamp(actor.scene);
      for (const h of hiding) {
        const { s, p, hunter, q } = setup(h);
        q.x = 0;
        q.z = 8;
        p.role = role;
        action(s, p)[1]();
        resolve(s, 1.1);
        action(s, hunter)[1]();
        searcher.scene.position.set(hunter.x, 0, hunter.z);
        searcher.scene.rotation.y = hunter.yaw + Math.PI;
        for (let i = 0; i <= 34; i++) {
          const point = aimPoint(s, hunter);
          if (point) {
            searcher.play(
              "Idle",
              0.04,
              { ...hunter, gesture: { ...hunter.gesture, target: point } },
              null,
              lite,
            );
            if (i === 8)
              maxGap = Math.max(
                maxGap,
                sil.bones.Middle2R.getWorldPosition(new Vector3()).distanceTo(
                  point,
                ),
              );
          }
          const c = coverPose(p);
          if (c) {
            actor.scene.position.set(c.x, 0, c.z);
            actor.scene.rotation.y = c.yaw + Math.PI;
            actor.play("Idle", 0.04, { ...p, sheltering: c }, null, lite);
            lamp(p, 0.04, lite, s);
            assert.ok(!actor.scene.getObjectByName("Field lamp").visible);
            const y = rig.bones.Head.getWorldPosition(new Vector3()).y;
            min = Math.min(min, y);
            if (c.bed && c.slide > 0.01) maxFlat = Math.max(maxFlat, y);
          }
          resolve(s, 0.04);
        }
      }
    }
  }
  console.log({ min, maxFlat, maxGap });
  assert.ok(min > 0.03 && maxFlat < 0.25 && maxGap < 0.06);
});

import { Scene, Group } from "three";
import { observerLight } from "../src/engine/observerLight.js";

test("a stale lit mesh cannot spill light during entry, concealment or exit", () => {
  for (const lite of [true, false]) {
    const s = start([0, 1]),
      [eye, p] = s.players;
    Object.assign(eye, { x: 0, z: 5 });
    Object.assign(p, { x: 0, z: 3, light: true });
    const scene = new Scene(),
      torch = new Group();
    torch.position.set(p.x, 1, p.z);
    scene.add(torch);
    const cast = new Map([[p.role, { litLamp: torch }]]),
      update = observerLight(scene, lite ? 1 : 5, lite);
    const spot = scene.getObjectByName("Field spill");
    for (const [i, h] of hiding.entries()) {
      assert.equal(update(s, eye, cast), p.id);
      assert.ok(spot.intensity > 0);
      // Deliberately keep the old lamp and light bit alive to exercise the beam filter.
      for (const phase of ["enter", "hidden", "exit"]) {
        p.cover =
          phase === "hidden"
            ? undefined
            : { spot: i, entering: phase === "enter" };
        p.hidden = phase === "exit" ? undefined : i;
        assert.equal(update(s, eye, cast), undefined, h.name + " " + phase);
        assert.equal(spot.intensity, 0);
        assert.equal(spot.shadow.autoUpdate, false);
      }
      delete p.cover;
    }
  }
});
