import test from "node:test";
import assert from "node:assert/strict";
import { action, start, resolve } from "../shared/match.js";
import { equipment } from "../shared/serviceWing.js";
import { views } from "../src/views.js";
import { sounds } from "../src/engine/noises.js";
import { blocked, place } from "../shared/world.js";
import { floorAt } from "../shared/floor.js";
import { sample } from "../src/engine/sound.js";
function at(p, id) {
  const name = {
    spin: "Washer",
    hood: "Kitchen extractor",
    watch: "Linen camera",
  }[id];
  const [, x, z, yaw, pitch] = views.find((v) => v[0] === name);
  Object.assign(p, { x, z, yaw, pitch });
}
function use(s, p, label) {
  const choice = action(s, p);
  assert.equal(choice?.[0], label);
  choice[1]();
}
for (const id of ["spin", "hood"]) {
  const q = equipment[id],
    name = q.name.toLowerCase();
  test(name + " contact, mutual exclusion, manual stop and expiry", () => {
    const s = start([0, 1, 2]),
      [h, p, b] = s.players;
    at(p, id);
    at(b, id);
    assert.ok(!blocked(s, p.x, p.z));
    use(s, p, "Start " + name);
    assert.ok(!action(s, b));
    resolve(s, 0.3);
    assert.ok(!s[id]);
    resolve(s, 0.02);
    assert.equal(s[id], q.duration);
    resolve(s, 0.6);
    use(s, b, "Stop " + name);
    resolve(s, 0.4);
    assert.ok(!s[id]);
    p.x = b.x = 0;
    at(h, id);
    use(s, h, "Start " + name);
    resolve(s, 0.4);
    assert.ok(s[id]);
    resolve(s, q.duration);
    assert.ok(!s[id]);
  });
  test(name + " cancels on turning away, power loss or capture", () => {
    for (const mode of ["turn", "power", "capture"]) {
      const s = start([0, 1, 2]),
        p = s.players[1];
      at(p, id);
      use(s, p, "Start " + name);
      if (mode === "turn") p.yaw += Math.PI;
      if (mode === "power") s.dark = 10;
      if (mode === "capture") p.caught = true;
      resolve(s, 0.45);
      assert.ok(!s[id]);
    }
  });
  test(
    name + " has bounded audio and no repeated pulse on duplicate state",
    () => {
      const s = start([0, 1, 2]),
        p = s.players[1],
        mix = sounds(),
        heard = [];
      at(p, id);
      s[id] = 5;
      for (let i = 0; i < 3; i++) mix(s, p, p.yaw, (a) => heard.push(a.finish));
      assert.deepEqual(heard, [id]);
      p.x = -12;
      s[id] = 4;
      mix(s, p, p.yaw, (a) => heard.push(a.finish));
      assert.equal(heard.length, 1);
      const a = sample(
        {
          sampleRate: 24000,
          createBuffer: (_, n) => {
            const v = new Float32Array(n);
            return { getChannelData: () => v };
          },
        },
        id,
      ).getChannelData(0);
      assert.ok(
        a.every((t) => Math.abs(t) < 1) && a.some((t) => Math.abs(t) > 0.12),
      );
    },
  );
}
test("live linen camera is investigator only and power loss clears the feed and motors", () => {
  const s = start([0, 1, 2]),
    [h, p] = s.players;
  at(p, "watch");
  use(s, p, "View linen camera");
  resolve(s, 0.5);
  assert.ok(!p.camera);
  resolve(s, 0.08);
  assert.equal(p.camera, "linen");
  assert.equal(p.light, false);
  s.spin = 4;
  s.hood = 3;
  s.dark = 12;
  resolve(s, 0.04);
  assert.ok(!p.camera && !s.spin && !s.hood);
  use(s, p, "Check power");
  resolve(s, 0.8);
  assert.equal(p.note, "No power");
  p.x = 0;
  at(h, "watch");
  s.dark = 0;
  assert.ok(!action(s, h));
});
test("linen run is bounded and clear along both sides", () => {
  const s = start([0, 1]);
  for (let z = -21.4; z < -10.5; z += 0.1) {
    for (const x of [14.88, 15.92]) {
      assert.ok(!blocked(s, x, z));
      assert.equal(place({ x, z }), "Linen passage");
      assert.equal(floorAt({ x, z }), "metal");
    }
  }
  for (let x = 14; x < 16.81; x += 0.05)
    for (const z of [-10, -22]) assert.ok(blocked(s, x, z, 0));
});
