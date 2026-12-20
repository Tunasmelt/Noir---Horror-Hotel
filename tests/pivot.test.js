import test from "node:test";
import assert from "node:assert/strict";
import { steering, turnClip } from "../src/engine/steering.js";
import { loadCast, roles } from "./castFixture.js";
test("quarter turn takes the short path, settles and stops stepping at 30 and 60 Hz", () => {
  for (const hz of [30, 60]) {
    const step = steering(),
      p = { yaw: -0.05, x: 1, z: 3, motion: "Idle" };
    let last = step(p, 1 / hz, false);
    p.yaw += Math.PI * 0.5;
    let peak = 0;
    for (let i = 0; i < hz; i++) {
      const q = step(p, 1 / hz, false);
      peak = Math.max(peak, q.step);
      assert.ok(Math.abs(q.angle - last.angle) < 6 / hz);
      last = q;
    }
    assert.ok(peak > 0.85 && last.step < 0.01);
    assert.ok(Math.abs(Math.sin(last.angle - p.yaw - Math.PI)) < 0.001);
    p.yaw -= 2 * Math.PI - 0.02;
    assert.ok(step(p, 0.02, false).step < 0.02);
    p.yaw += 2;
    assert.equal(step(p, 0.1, true).step, 0);
  }
});
test("backpedalling and strafe keep facing toward the view, teleports clear turn state", () => {
  const step = steering(),
    p = { yaw: 0, motion: "Walk", direction: 0, x: 0, z: 0 };
  const q = step(p, 0.04, false);
  assert.ok(q.back && Math.cos(q.angle) < -0.99);
  p.direction = Math.PI / 2;
  const r = step(p, 0.04, false);
  assert.ok(!r.back && Math.abs(r.twist) < 0.8);
  p.x = 40;
  p.motion = "Idle";
  p.yaw = 2;
  assert.equal(step(p, 0.04, false).step, 0);
});
test("each turn is derived from the actor's captured walk with a quarter rotation in editable clips", async () => {
  for (const role of roles) {
    const walk = (await loadCast(role)).animations.find(
      (c) => c.name === "Walk",
    );
    for (const sign of [-1, 1]) {
      const c = turnClip(walk, sign);
      const hip = c.tracks.find((t) => t.name === "Hips.quaternion");
      assert.ok(
        Math.abs(hip.values.at(-3) - Math.sin((sign * Math.PI) / 4)) < 0.001,
      );
      assert.ok(
        c.tracks.some(
          (t) =>
            t.name === "ShinL.quaternion" &&
            t.values.some((x) => x > 0.01 && x < 0.99),
        ),
      );
    }
  }
});
test("a slow keyboard turn eventually moves the planted feet", () => {
  const step = steering(),
    p = { yaw: 0, motion: "Idle", x: 0, z: 0 };
  let peak = 0;
  for (let i = 0; i < 55; i++) {
    p.yaw += 0.019;
    peak = Math.max(peak, step(p, 1 / 60, false).step);
  }
  assert.ok(peak > 0.85);
});
