import test from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import { snapshots } from "../shared/snapshots.js";
import { prediction } from "../shared/prediction.js";
for (const delay of [0, 40, 80, 120]) {
  test(
    "delayed reach and cover never rewind or predict a capture, one way " +
      delay +
      " ms",
    () => {
      const s = start([0, 1, 2]),
        [h, p, q] = s.players;
      Object.assign(h, { x: 0, z: 5, yaw: 0 });
      Object.assign(p, { x: 0, z: 4 });
      Object.assign(q, { x: -5.47, z: 2.42, yaw: 0 });
      const buf = snapshots(),
        pred = prediction();
      let reach = Infinity,
        age = 0,
        commits = 0;
      for (let i = 0; i < 27; i++) {
        if (i === 2) {
          action(s, h)[1]();
          action(s, q)[1]();
        }
        resolve(s, 0.04);
        const now = delay + 40 * i + ((i * 13) % 19),
          packet = structuredClone(s);
        buf.push(packet, now);
        const [a, b, c] = buf.read(now, packet, 1).players;
        assert.equal(b, packet.players[1]);
        if (a.gesture) {
          assert.ok(a.gesture.remaining <= reach + 1e-8);
          reach = a.gesture.remaining;
          if (a.gesture.committed) {
            commits++;
            assert.ok(b.caught && reach <= 0.53 + 1e-8);
          }
        }
        if (c.cover) {
          assert.ok(c.cover.age >= age);
          age = c.cover.age;
        }
        pred.record({ x: 0, z: 1, yaw: 0, use: true, light: true });
        const local = pred.read(packet, b, i - Math.round(delay / 20));
        assert.equal(local.caught, b.caught);
        if (b.caught) assert.equal(local, b);
      }
      assert.ok(commits > 0 && age > 0.55);
    },
  );
}
test("an observer never blends between two partners or across a long stall", () => {
  const b = snapshots(0),
    s = start([0, 1, 2]);
  s.players[0].gesture = { partner: 1, seq: 1, remaining: 0.6 };
  b.push(structuredClone(s), 0);
  s.players[0].gesture = { partner: 2, seq: 2, remaining: 0.85 };
  s.time -= 0.04;
  b.push(structuredClone(s), 40);
  assert.deepEqual(b.read(21, s, 2).players[0].gesture, s.players[0].gesture);
  s.players[1].x += 1;
  s.time -= 0.42;
  b.push(structuredClone(s), 460);
  assert.equal(b.read(300, s, 2).players[1], s.players[1]);
});
