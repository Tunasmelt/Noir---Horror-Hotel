import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { plantDoors, lockers } from "../shared/plant.js";
import { start, action, resolve } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { visible, blocked, dist, hiding } from "../shared/world.js";
import { views } from "../src/views.js";
const rows = JSON.parse(readFileSync("assets/scene-inventory.json")).instances;
test("all four plant doors clear a 1.4 m channel in both directions during a blackout", () => {
  const s = start([0, 1]),
    p = s.players[1];
  s.dark = 40;
  for (const [x, z, side] of plantDoors) {
    const hits = rows.filter(
      ([, n, t, a, b, c, w, h, d]) =>
        b + h / 2 > 0.06 &&
        b - h / 2 < 2.05 &&
        Math.abs(a - x) < w / 2 + (side ? 0.55 : 0.7) &&
        Math.abs(c - z) < d / 2 + (side ? 0.7 : 0.55),
    );
    assert.deepEqual(hits, []);
    for (const direction of [-1, 1]) {
      const pos = (u) => ({ x: x + (side ? u : 0), z: z + (side ? 0 : u) });
      Object.assign(p, pos(-direction));
      assert.ok(visible(s, p, pos(direction)));
      for (let i = 0; i < 16; i++)
        move(
          s,
          p,
          { x: side ? direction : 0, z: side ? 0 : direction, yaw: 0 },
          0.04,
        );
      assert.ok(dist(p, pos(direction)) < 0.15);
    }
  }
});
test("no gaps in extended perimeter and no embedded practice starts", () => {
  const s = start([1, 2]);
  for (let z = -15; z <= 6; z += 0.08)
    for (const x of [-47, -33]) assert.ok(blocked(s, x, z, 0));
  for (let x = -47; x <= -33; x += 0.08)
    for (const z of [-15, 6]) assert.ok(blocked(s, x, z, 0));
  for (const [name, x, z] of views)
    if (x < -25) assert.ok(!blocked(s, x, z), name);
});
for (const h of lockers)
  test("locker " + h.x + " supports discovery and rescue in the dark", () => {
    const s = start([0, 1, 2]),
      [hunter, p, ally] = s.players;
    s.dark = 30;
    Object.assign(p, { x: h.x, z: h.z + 0.89, yaw: 0 });
    action(s, p)[1]();
    resolve(s, 1);
    assert.equal(p.hidden, hiding.indexOf(h));
    assert.ok(!p.light);
    Object.assign(hunter, { x: h.x + 0.81, z: h.z + 0.88, yaw: 0 });
    const search = action(s, hunter);
    assert.equal(search[0], "Search locker");
    search[1]();
    resolve(s, 0.31);
    assert.ok(p.caught);
    resolve(s, 1);
    Object.assign(ally, { x: h.x - 0.83, z: h.z + 0.89, yaw: -Math.PI / 2 });
    const rescue = action(s, ally);
    assert.equal(rescue[0], "Rescue");
    rescue[1]();
    resolve(s, 0.45);
    assert.ok(!p.caught && p.injured > 0 && s.dark);
  });
