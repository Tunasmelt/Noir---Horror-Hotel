import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { start } from "../shared/match.js";
import { visible } from "../shared/world.js";
import { doors, panelHit } from "../shared/props.js";
import { snapshots } from "../shared/snapshots.js";
import { observerLight } from "../src/engine/observerLight.js";
import { stepMix } from "../src/engine/sound.js";
import { mixTargets } from "../src/engine/ambience.js";
import { aperture } from "../src/engine/acoustics.js";
test("all four hotel doors muffle footsteps and suppress chase through a closed leaf", () => {
  for (const [i, [x, z]] of doors.entries()) {
    const s = start([1, 2]),
      [h, p] = s.players;
    Object.assign(p, { x: x - Math.sign(x) * 1.4, z });
    Object.assign(h, { x: x + Math.sign(x) * 1.4, z, motion: "Sprint" });
    assert.equal(stepMix(s, p, h, 0).cutoff, 550);
    assert.equal(mixTargets(s, p).score, 0);
    s.open[i] = true;
    assert.equal(stepMix(s, p, h, 0).cutoff, 6200);
    assert.ok(mixTargets(s, p).score > 0);
  }
});
test("a partly exposed source softens at a jamb without chase through the wall", () => {
  const s = start([1, 2]),
    [h, p] = s.players;
  s.open[3] = true;
  Object.assign(p, { x: 1.65, z: 5 });
  Object.assign(h, { x: 6.306, z: 6.936, motion: "Sprint" });
  const path = aperture(s, p, h);
  assert.ok(!path.direct && path.open > 0 && path.open < 1);
  const partial = stepMix(s, p, h, 0);
  assert.ok(partial.cutoff > 550 && partial.cutoff < 6200);
  assert.equal(mixTargets(s, p).score, 0);
  assert.equal(stepMix(s, p, { ...h, hidden: 0 }, 0), undefined);
  assert.equal(stepMix(s, p, { ...h, x: 40 }, 0), undefined);
});
test("a clear torso cannot project a lamp hidden behind the jamb", () => {
  const s = start([1, 2]),
    [h, p] = s.players;
  s.open[3] = true;
  Object.assign(p, { x: 1.65, z: 5 });
  Object.assign(h, { x: 6.4, z: 6.72, light: true });
  const world = new T.Scene(),
    lamp = new T.Group(),
    cast = new Map([[h.role, { litLamp: lamp, scene: {} }]]);
  world.add(lamp);
  lamp.position.set(h.x, 1, h.z);
  assert.ok(visible(s, p, h));
  for (const lite of [true, false]) {
    const spill = observerLight(world, 1, lite);
    lamp.rotation.y = Math.PI;
    assert.equal(spill(s, p, cast), h.id);
    lamp.rotation.y = 0;
    lamp.position.z = 7.08;
    assert.equal(spill(s, p, cast), undefined);
    lamp.position.z = h.z;
  }
});
test("a current panel rejects a stale buffered position and retains smooth aim", () => {
  const history = snapshots(85);
  let latest;
  for (const [t, x] of [
    [0, 4],
    [40, 4.2],
    [80, 4.65],
  ]) {
    latest = start([1, 2]);
    latest.time = 900 - t / 1000;
    latest.open[3] = t < 80;
    Object.assign(latest.players[0], { x, z: 5, yaw: t / 100 });
    history.push(latest, t);
  }
  const shown = history.read(105, latest, 2).players[0];
  assert.equal(shown.x, 4.65);
  assert.ok(!panelHit(latest, 3, shown.x, shown.z, 0.34));
  assert.ok(Math.abs(shown.yaw - 0.2) < 0.001);
  assert.equal(latest.players[0].yaw, 0.8);
});
