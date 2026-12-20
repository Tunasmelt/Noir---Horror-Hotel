import test from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import { sounds } from "../src/engine/noises.js";
import { sample } from "../src/engine/sound.js";
function setup() {
  const s = start([0, 1, 2]),
    [, p, q] = s.players;
  for (const a of [p, q])
    Object.assign(a, { x: 11.1, z: 7.71, yaw: -Math.PI / 2 });
  action(s, p)[1]();
  resolve(s, 0.91);
  return { s, p, q };
}
test("competing wind attempts trigger one delayed cue, audible beyond the cupboard", () => {
  const { s, p, q } = setup();
  assert.equal(action(s, p)[0], "Wind timer");
  action(s, p)[1]();
  action(s, q)[1]();
  resolve(s, 0.21);
  assert.equal(s.timer.seq, 1);
  p.x = 8;
  p.z = 6;
  const fire = sounds(),
    events = [];
  const play = (m) => events.push(m.finish);
  fire(s, p, 0, play);
  assert.ok(!events.includes("alarm"));
  resolve(s, 3.5);
  fire(s, p, 0, play);
  assert.ok(!events.includes("alarm"));
  resolve(s, 0.5);
  fire(s, p, 0, play);
  fire(s, p, 0, play);
  assert.equal(events.filter((n) => n === "alarm").length, 1);
  const remote = [];
  sounds()(s, { x: 40, z: 2 }, 0, (m) => remote.push(m));
  assert.deepEqual(remote, []);
  assert.equal(action(s, q), undefined);
  resolve(s, 9);
  assert.equal(action(s, q)[0], "Open cupboard");
});
test("turning away before winding stops the timer, and the chime has audio headroom", () => {
  const { s, p } = setup();
  action(s, p)[1]();
  p.yaw = 0;
  resolve(s, 0.2);
  assert.ok(!s.timer);
  const ctx = {
    sampleRate: 24000,
    createBuffer: (_, n) => {
      const a = new Float32Array(n);
      return { getChannelData: () => a };
    },
  };
  for (const f of ["alarm", "slide", "winder"]) {
    const a = sample(ctx, f).getChannelData();
    const peak = Math.max(...a.map(Math.abs));
    assert.ok(peak > 0.2 && peak < 1);
  }
});
