import test from "node:test";
import assert from "node:assert/strict";
import {
  blocked,
  hiding,
  items,
  lifts,
  exits,
  dist,
  terminal,
  breaker,
  monitor,
} from "../shared/world.js";
import { action, start, resolve } from "../shared/match.js";
import { move } from "../shared/movement.js";
// Walk a quarter-metre grid using actual server collision. Never teleport through walls.
function walk(s, p, x, z) {
  const step = 0.25,
    round = (n) => Math.round(n * 4) * step;
  const dest = { x, z },
    root = { x: round(p.x), z: round(p.z) },
    stack = [root],
    seen = new Set();
  for (let i = 0; i < stack.length; i++) {
    const at = stack[i];
    if (dist(at, dest) < 0.21) {
      const path = [];
      for (let n = at; n.parent; n = n.parent) path.unshift(n);
      Object.assign(p, root);
      for (const n of path) {
        const dx = Math.sign(n.x - p.x),
          dz = Math.sign(n.z - p.z);
        move(s, p, { x: dx, z: dz, yaw: 0 }, step / 3.3);
        assert.ok(dist(n, p) < 0.001);
      }
      return;
    }
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = at.x + step * a,
        nz = at.z + step * b,
        key = nx + "," + nz;
      if (
        seen.has(key) ||
        Math.abs(nx) > 50 ||
        Math.abs(nz) > 21 ||
        blocked(s, nx, nz)
      )
        continue;
      seen.add(key);
      stack.push({ x: nx, z: nz, parent: at });
    }
  }
  assert.fail("No path to " + x + ", " + z);
}
test("from spawn to three records through the guest passage, rooftop, then either exit", () => {
  for (const e of exits) {
    const s = start([1, 2]),
      p = s.players[1];
    function use(x, z, label) {
      walk(s, p, x, z);
      if (z === 4.25) p.yaw = Math.PI;
      const a = action(s, p);
      assert.equal(a?.[0], label);
      a[1]();
      resolve(s, 0.85);
    }
    use(-3, 5, "Open door");
    use(-11, 3, "Collect record");
    use(-11, -7, "Collect record");
    use(-5, -5, "Open door");
    use(3, -5, "Open door");
    use(11, -7, "Collect record");
    use(2.75, -8.5, "Lift to Roof");
    use(40, -4, "Transmit");
    use(40, 4.25, "Lift to Reception");
    use(e.x, e.z, "Escape");
    resolve(s, 0.04);
    assert.equal(s.end, "Investigators escaped");
  }
});
test("basement restores lights and camera access", () => {
  const s = start([1, 2]),
    [hunter, p] = s.players;
  Object.assign(hunter, breaker, { yaw: 0 });
  action(s, hunter)[1]();
  resolve(s, 0.8);
  assert.ok(s.dark);
  walk(s, p, -2.75, -8.5);
  action(s, p)[1]();
  resolve(s, 0.8);
  walk(s, p, -40, -3);
  action(s, p)[1]();
  resolve(s, 0.8);
  assert.equal(s.dark, 0);
  walk(s, p, -40, 4.25);
  p.yaw = Math.PI;
  action(s, p)[1]();
  resolve(s, 0.8);
  s.open.fill(true);
  walk(s, p, 10.75, -6.5);
  s.found = [2];
  action(s, p)[1]();
  resolve(s, 0.8);
  assert.ok(p.camera);
  action(s, p)[1]();
  resolve(s, 0.8);
  assert.ok(!p.camera);
});
test("both wardrobes and all four beds support hiding and searches", () => {
  for (const h of hiding) {
    const s = start([1, 2]),
      [q, p] = s.players;
    Object.assign(p, h);
    Object.assign(q, h);
    action(s, p)[1]();
    assert.ok(p.hidden != null);
    resolve(s,1.1);action(s, q)[1]();assert.ok(!p.caught);resolve(s,.32);
    assert.ok(p.caught);
  }
});
