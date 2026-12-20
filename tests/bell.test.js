import { test } from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import { bellTravel } from "../shared/props.js";
import { bellMix } from "../shared/bell.js";
import { sample } from "../src/engine/sound.js";
function setup() {
  const s = start([0, 1, 2]),
    p = s.players[1],
    other = s.players[2];
  for (const q of [p, other]) Object.assign(q, { x: 0.606, z: -5.18, yaw: 0 });
  return { s, p, other };
}
test("one reception strike at fingertip contact, with a shared cooldown and a working phone", () => {
  const { s, p, other } = setup();
  assert.equal(action(s, p)[0], "Ring desk bell");
  action(s, p)[1]();
  action(s, other)[1]();
  resolve(s, 0.12);
  assert.ok(!s.bell);
  resolve(s, 0.04);
  assert.equal(s.bell.seq, 1);
  assert.equal(bellTravel(s), 1);
  resolve(s, 0.4);
  assert.equal(bellTravel(s), 0);
  assert.equal(action(s, p), undefined);
  p.yaw = -0.5;
  assert.equal(action(s, p)[0], "Check telephone");
  p.yaw = 0;
  resolve(s, 4);
  action(s, p)[1]();
  resolve(s, 0.2);
  assert.equal(s.bell.seq, 2);
});
test("a cancelled press or approach behind reception never rings", () => {
  for (const changes of [
    { caught: true },
    { x: 2.8 },
    { yaw: Math.PI },
    { camera: true },
    { hidden: 0 },
    { out: true },
    { z: -7.5, yaw: Math.PI },
  ]) {
    const { s, p } = setup();
    action(s, p)[1]();
    Object.assign(p, changes);
    resolve(s, 0.25);
    assert.ok(!s.bell);
  }
});
test("bell sample decays, pans toward desk and excludes other floors and stale strikes", () => {
  const { s, p } = setup();
  action(s, p)[1]();
  resolve(s, 0.2);
  const mix = bellMix(s, p, 0);
  assert.ok(mix.volume > bellMix(s, { x: 0, z: 6 }, 0).volume);
  assert.ok(bellMix(s, { x: 0, z: 6 }, 0).pan > 0);
  assert.ok(!bellMix(s, { x: 40, z: 0 }, 0));
  resolve(s, 2);
  assert.ok(!bellMix(s, p, 0));
  const ctx = {
    sampleRate: 24000,
    createBuffer: (_, n) => {
      const d = new Float32Array(n);
      return { getChannelData: () => d };
    },
  };
  const data = sample(ctx, "bell").getChannelData();
  assert.equal(data.length, 36000);
  const peak = (a) => Math.max(...a.map(Math.abs));
  assert.ok(
    peak(data) > 0.4 && peak(data) < 1 && peak(data.slice(-2400)) < 0.01,
  );
});
