import { test } from "node:test";
import assert from "node:assert/strict";
import { start, resolve } from "../shared/match.js";
import { leafPose, pendulum } from "../shared/traces.js";
import { sounds } from "../src/engine/noises.js";
test("a sprint scatters a bounded persistent paper trail once for both witnesses", () => {
  const s = start([1, 2]),
    p = s.players[1];
  Object.assign(p, { x: 0, z: 3.9, motion: "Walk", direction: Math.PI });
  resolve(s, 0.04);
  assert.ok(!s.scuffs);
  Object.assign(p, { motion: "Sprint", boost: 1 });
  resolve(s, 0.04);
  assert.equal(s.scuffs[0].seq, 1);
  const listen = sounds(),
    cues = [];
  for (let i = 0; i < 7; i++) {
    listen(s, p, 0, (m) => cues.push(m.finish));
    resolve(s, 0.04);
  }
  assert.deepEqual(cues, ["rustle"]);
  const a = leafPose(s, 0, 1, false);
  assert.ok(a.y > 0.08);
  assert.deepEqual(a, leafPose(JSON.parse(JSON.stringify(s)), 0, 1, false));
  assert.ok(leafPose(s, 0, 1, true).y < 0.04);
  p.z = 0;
  resolve(s, 2);
  const b = leafPose(s, 0, 1, false);
  resolve(s, 1);
  assert.deepEqual(leafPose(s, 0, 1, false), b);
  assert.ok(b.z < 3.45 && b.y < 0.04);
});
test("vault impact swings the hanging tags and settles without changing the route", () => {
  const s = start([1, 2]),
    p = s.players[1];
  Object.assign(p, { z: -7.46, x: 0, impact: 0.2, landings: 1 });
  resolve(s, 0.04);
  resolve(s, 0.092);
  assert.ok(Math.abs(pendulum(s, 0, false)) > 0.15);
  assert.equal(pendulum(s, 0, true), 0);
  p.impact = 0;
  resolve(s, 4);
  assert.equal(pendulum(s, 0, false), 0);
  assert.equal(p.z, -7.46);
});
