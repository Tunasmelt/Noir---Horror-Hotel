import test from "node:test";
import assert from "node:assert/strict";
import { move } from "../shared/movement.js";
import { start } from "../shared/match.js";
import { stepMix, floorAt } from "../src/engine/sound.js";
test("floor sounds follow rendered rug ends, wet stone, kitchen tiles and rooftop grate", () => {
  for (const [x, z, name] of [
    [0, 0, "carpet"],
    [-8, 6, "carpet"],
    [-8, 2, "wood"],
    [8, -5, "wood"],
    [8, 4, "tile"],
    [0, -8, "wood"],
    [40, 0, "metal"],
    [42, 0, "stone"],
    [0, 13, "stone"],
  ])
    assert.equal(floorAt({ x, z }), name);
});
test("quiet carpet, shorter outdoor steps and alternating foot placement preserve travel", () => {
  const s = start([0, 1]);
  function travel(x, z) {
    const p = { ...s.players[1], x, z };
    for (let i = 0; i < 10; i++) move(s, p, { x: 0, z: -1, yaw: 0 }, 0.02);
    assert.ok(Math.abs(z - p.z - 0.66) < 1e-6);
    return [stepMix(s, p, p, 0).volume, p.stride];
  }
  const carpet = travel(0, 7),
    wood = travel(2, 7),
    wet = travel(42, 3);
  assert.ok(carpet[0] < wood[0] && wood[1] < wet[1]);
  const q = { x: 1.34, z: 2, motion: "Walk", direction: 0, stride: 1 };
  const one = stepMix(s, q, q, 0);
  q.stride++;
  assert.notEqual(one.finish, stepMix(s, q, q, 0).finish);
});
