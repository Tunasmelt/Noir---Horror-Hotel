import test from "node:test";
import assert from "node:assert/strict";
import { action, start, resolve } from "../shared/match.js";
import { visible, blocked, dist } from "../shared/world.js";
import { move } from "../shared/movement.js";
import { views } from "../src/views.js";
import { panels } from "../shared/foyer.js";
function setup() {
  const s = start([0, 1, 2, 3]),
    [h, a, b, c] = s.players;
  for (const [p, n] of [
    [a, "Staff passage"],
    [b, "Security shutter"],
    [c, "Gallery lights"],
  ]) {
    const [, x, z, yaw, pitch] = views.find(([v]) => v === n);
    Object.assign(p, { x, z, yaw, pitch });
    assert.ok(!blocked(s, x, z));
  }
  return { s, h, a, b, c };
}
function use(s, p, label) {
  const v = action(s, p);
  assert.equal(v?.[0], label);
  v[1]();
}
test("a single timed closure is usable on both sides and reopens before reset", () => {
  for (const from of ["a", "b"]) {
    const group = setup(),
      { s, a, b } = group,
      p = group[from];
    use(s, p, "Close shutter");
    assert.notEqual(action(s, p === a ? b : a)?.[0], "Close shutter");
    resolve(s, 0.29);
    assert.ok(!s.shutter);
    resolve(s, 0.03);
    assert.equal(s.shutter.drop, 0);
    resolve(s, 0.8);
    assert.equal(s.shutter.drop, 1);
    assert.ok(blocked(s, 4, -8.2));
    assert.ok(!visible(s, { x: 3, z: -8.2 }, { x: 5, z: -8.2 }));
    resolve(s, 7.9);
    assert.ok(!blocked(s, 4, -8.2));
    assert.equal(action(s, p)[0], "Check shutter");
    resolve(s, 10);
    assert.equal(action(s, p)[0], "Close shutter");
  }
});
test("a player under the shutter keeps it open and power loss releases it", () => {
  const { s, h, a } = setup();
  Object.assign(h, { x: 4, z: -8.17 });
  use(s, a, "Close shutter");
  resolve(s, 0.32);
  resolve(s, 1.5);
  assert.ok(s.shutter.waiting && !blocked(s, h.x, h.z));
  for (let i = 0; i < 9; i++) move(s, h, { x: 1, z: 0, yaw: 0 }, 0.04);
  resolve(s, 1);
  assert.ok(blocked(s, 4, -8.2));
  s.dark = 5;
  resolve(s, 0.65);
  assert.ok(!blocked(s, 4, -8.2) && !s.shutter.remaining);
});
test("gallery dimming is local, timed and reversible, and interruption is free", () => {
  const { s, c, a } = setup();
  use(s, a, "Close shutter");
  a.yaw += Math.PI;
  resolve(s, 0.45);
  assert.ok(!s.shutter && !a.gesture);
  use(s, c, "Dim gallery");
  resolve(s, 0.83);
  assert.ok(!s.dark && s.dim > 14);
  use(s, c, "Restore gallery");
  resolve(s, 0.85);
  assert.equal(s.dim, 0);
  use(s, c, "Dim gallery");
  resolve(s, 0.35);
  resolve(s, 15.1);
  assert.equal(s.dim, 0);
  s.dark = 2;
  use(s, c, "Check power");
  resolve(s, 0.45);
  assert.equal(s.dim, 0);
});
test("both directions allow escape and the closed shutter stops a sprint and sight", () => {
  for (const sign of [-1, 1]) {
    const { s, h, a } = setup();
    Object.assign(h, { x: 4 - 1.3 * sign, z: -8.2 });
    for (let i = 0; i < 16; i++)
      move(s, h, { x: sign, z: 0, run: true, yaw: 0 }, 0.04);
    assert.ok((h.x - 4) * sign > 1);
    use(s, a, "Close shutter");
    resolve(s, 0.32);
    resolve(s, 0.82);
    for (let i = 0; i < 25; i++)
      move(s, h, { x: -sign, z: 0, run: true, yaw: 0 }, 0.04);
    assert.ok((h.x - 4) * sign > 0.45);
    Object.assign(a, { x: 4 - sign * 0.62, z: -8.2 });
    assert.ok(dist(h, a) < 1.5 && !visible(s, h, a));
  }
});
test("pressing against a closed shutter never triggers its occupancy hold", () => {
  const { s, h, a } = setup();
  use(s, a, "Close shutter");
  resolve(s, 0.32);
  resolve(s, 0.82);
  Object.assign(h, { x: 3.53, z: -8.2 });
  for (let i = 0; i < 40; i++) {
    move(s, h, { x: 1, z: 0, yaw: 0 }, 0.04);
    resolve(s, 0.04);
  }
  assert.equal(s.shutter.drop, 1);
  assert.ok(h.x < 3.55);
});
test("Security folds clear of both controls and the full centre lane from either side", () => {
  for (const sign of [-1, 1]) {
    const { s, h, a, b } = setup();
    Object.assign(h, { x: 4 - sign * 1.1, z: -5, yaw: (-sign * Math.PI) / 2 });
    use(s, h, "Open door");
    assert.equal(s.hinges[2], sign);
    assert.ok(h.gesture.target.z < -5);
    for (let frame = 0; frame < 24; frame++) {
      resolve(s, 0.04);
      for (const [p, id] of [
        [a, "frontShutter"],
        [b, "backShutter"],
      ]) {
        assert.ok(visible(s, p, panels[id]));
        assert.equal(action(s, p)?.[0], "Close shutter");
      }
      for (let z = -8.8; z <= -7.6; z += 0.1)
        for (let x = 2.9; x <= 5.1; x += 0.1) assert.ok(!blocked(s, x, z));
    }
    assert.ok(s.open[2] && !s.swings?.[2]);
  }
});
