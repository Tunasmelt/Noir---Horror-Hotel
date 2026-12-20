// One controller, shared by the 25 Hz simulation test and loopback WebSocket clients.
// Only the waypoints are scripted. All movement and interactions run on game rules.
import assert from "node:assert/strict";
import { action } from "../shared/match.js";
import { place } from "../shared/world.js";
export function itinerary(detour, side, pursuit = false) {
  const steps = [],
    visited = new Set(),
    events = [];
  const walk = (...points) => points.forEach(([x, z]) => steps.push({ x, z }));
  const use = (label, yaw = 0) => steps.push({ label, yaw });
  walk([-2.8, 7.5], [-3, 5]);
  use("Open door", Math.PI / 2);
  walk([-7.5, 5], [-7.5, 3.48], [-11, 3.48]);
  use("Collect record");
  walk([-7.5, 3.48], [-7.5, -6.5], [-11, -6.5]);
  use("Collect record");
  walk([-8, -6.5], [-8, -12.95]);
  if (detour)
    walk([-8.7, -12.95], [-8.7, -19.5], [10.3, -19.5], [10.3, -12.95]);
  walk([6.5, -12.95], [6.5, -6.5], [11, -6.5]);
  use("Collect record");
  walk([6.5, -6.5], [6.5, -5], [5, -5]);
  use("Open door", Math.PI / 2);
  walk([2.77, -5], [2.77, -8.24]);
  use("Lift to Roof", -0.27);
  walk([40, -3.21]);
  use("Transmit");
  walk([40, 4.25]);
  use("Lift to Reception", Math.PI);
  walk([2.71, -4.1], [2.56, 3], [2.57, 8.91]);
  if (pursuit) {
    const switchTo = (seat) => steps.push({ seat });
    switchTo(4);
    walk([0, 11], [4 * side, 12.5]);
    switchTo(0);
    walk(
      [2.7, -8],
      [2.7, -4],
      [2.56, 3],
      [2.57, 7],
      [0, 9],
      [0, 11],
      [side * 4, 11.49],
    );
    switchTo(4);
    walk([side * 5.13, 18.38]);
    switchTo(0);
    walk([side * 5.13, 17.29]);
    use("Capture", Math.PI);
    switchTo(1);
  }
  for (const sign of [side, -side, side]) {
    if (pursuit && sign === side)
      walk(
        [0, 11],
        [side * 2.08, 12.31],
        [side * 2.08, 17.55],
        [side * 3.11, 18.64],
      );
    else walk([0, 11], [4 * sign, 12.5], [4 * sign, 18.64]);
    use("Escape", Math.PI);
    steps.push({ next: true });
  }
  let seat = 1,
    wait = 0,
    idle = 0;
  function read(s) {
    const p = s.players[seat];
    visited.add(place(p));
    if (s.end) return;
    const still = { x: 0, z: 0, light: true, yaw: p.yaw };
    if (wait) {
      wait--;
      return [p, still];
    }
    while (steps.length) {
      const q = steps[0];
      if (q.seat != null) {
        steps.shift();
        seat = q.seat;
        return [p, still];
      }
      if (q.next) {
        assert.ok(p.out, "gate failed");
        steps.shift();
        seat++;
        return [p, still];
      }
      if (q.label) {
        const a = action(s, { ...p, yaw: q.yaw });
        assert.equal(
          a?.[0],
          q.label,
          JSON.stringify({ q, x: p.x, z: p.z, actual: a?.[0] }),
        );
        steps.shift();
        events.push([q.label, place(p), +(900 - s.time).toFixed(2)]);
        wait = q.label === "Escape" ? 0 : 23;
        return [p, { ...still, yaw: q.yaw, use: true }];
      }
      const dx = p.x - q.x,
        dz = p.z - q.z;
      if (Math.hypot(dx, dz) < 0.14) {
        steps.shift();
        idle = 0;
        continue;
      }
      assert.ok(
        ++idle < 220,
        "Blocked " + JSON.stringify({ q, x: p.x, z: p.z }),
      );
      return [p, { ...still, z: -1, yaw: Math.atan2(dx, dz) }];
    }
    throw Error("No majority");
  }
  function finish(s) {
    assert.equal(s.end, "Investigators escaped");
    assert.equal(s.found.length, 3);
    assert.ok(s.sent && visited.has("North Arcade"));
    for (const n of ["Room 103", "Room 104", "Winter Salon", "Laundry"])
      assert.equal(visited.has(n), detour);
    assert.equal(s.players.filter((q) => q.out).length, 3);
    if (pursuit) assert.ok(s.players[4].caught);
    return {
      pursuit,
      seats: s.players.length,
      route: detour ? "suite" : "arcade",
      firstGate: side < 0 ? "west" : "east",
      events,
      seconds: +(900 - s.time).toFixed(2),
    };
  }
  return { read, finish };
}
