// Script genuine seats at ordinary spawn points. Only input packets go to the server.
import { snapshots } from "../shared/snapshots.js";

import { attachRooms } from "../server/rooms.js";
import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import WebSocket from "ws";
import assert from "node:assert/strict";
const server = createServer();
attachRooms(server);
server.listen(0, "127.0.0.1");
await once(server, "listening");
async function play(count) {
  const history = snapshots();
  const samples = [];
  const delay = count === 5 ? 40 : 120;
  let next = 0,
    index = 0;
  const peers = [],
    room = randomUUID().slice(0, 6).toUpperCase();
  const snapshot = () => peers[0].state.s;
  const wait = async (fn, why) => {
    const end = performance.now() + 12000;
    while (!fn()) {
      if (performance.now() > end)
        throw Error(
          count +
            " seats stalled at " +
            why +
            " " +
            JSON.stringify(
              snapshot().players.map((p) => [p.role, p.x, p.z, p.note]),
            ),
        );
      await sleep(8);
    }
  };
  const all = (fn, label) =>
    wait(() => peers.every((c) => c.state?.s && fn(c.state.s)), label);
  try {
    for (let i = 0; i < count; i++) {
      const ws = new WebSocket(
        "ws://127.0.0.1:" +
          server.address().port +
          "/room/" +
          room +
          (i ? "" : "?create=1"),
      );
      ws.on("message", (raw) => (ws.state = JSON.parse(raw)));
      // Feed one passive observer the same ordered packets with jitter.
      // Drivers keep their original timing, so this measures the display path.
      if (i === 0)
        ws.on("message", (raw) => {
          const { s } = JSON.parse(raw);
          if (!s?.players) return;
          const now = performance.now();
          next = Math.max(next + 1, now + delay + ((index++ * 13) % 25) - 12);
          const due = next;
          setTimeout(() => {
            const at = performance.now();
            history.push(s, at);
            const display = history.read(at + 8, s, s.players[0].id);
            for (const [j, p] of s.players.entries()) {
              if (p.gesture?.record !== 1) continue;
              const q = display.players[j];
              samples.push({
                award: !!p.gesture.collected,
                lag: q.gesture?.remaining - p.gesture.remaining,
                match: !!q.gesture?.collected === display.found.includes(1),
              });
            }
          }, due - now);
        });
      peers.push(ws);
      await once(ws, "open");
    }
    await wait(() => peers.every((c) => c.state?.count === count), "join");
    peers[0].send('{"start":true}');
    await all((s) => s.players.length === count, "start");
    const send = (seat, input = {}) => {
      const p = snapshot().players[seat];
      peers
        .find((c) => c.state.id === p.id)
        .send(
          JSON.stringify({ x: 0, z: 0, yaw: p.yaw, light: true, ...input }),
        );
    };
    async function go(seat, ...path) {
      for (const [x, z] of path) {
        let last;
        await wait(() => {
          const s = snapshot();
          if (s === last) return false;
          last = s;
          const p = s.players[seat],
            dx = p.x - x,
            dz = p.z - z;
          if (Math.hypot(dx, dz) < 0.16) {
            send(seat);
            return true;
          }
          send(seat, { z: -1, yaw: Math.atan2(dx, dz) });
          return false;
        }, [seat, x, z].join("/"));
      }
    }
    const use = (seat, yaw) => send(seat, { use: true, yaw, pitch: -0.31 });
    await go(4, [-3, 5]);
    use(4, 2.11);
    await all((s) => s.open[1] && !s.swings?.[1], "open 102");
    await go(4, [-6.45, 5], [-7.08, 3.53], [-11.44, 3.3]);
    await go(1, [-1.4, 6.5], [-3, 5], [-6.45, 5], [-7.08, 3.53], [-10.56, 3.3]);
    use(4, -0.36);
    use(1, 0.36);
    await all(
      (s) => s.players.filter((q) => q.gesture?.record === 1).length === 1,
      "single owner",
    );
    await all(
      (s) =>
        s.found.includes(1) &&
        s.players.some((q) => q.gesture?.record === 1 && q.gesture.collected),
      "award",
    );
    await all((s) => !s.players.some((q) => q.gesture?.record === 1), "stow");
    await sleep(delay + 40);
    for (const c of peers) assert.deepEqual(c.state.s.found, [1]);
    assert.ok(samples.some((r) => r.award) && samples.some((r) => !r.award));
    assert.ok(samples.every((r) => r.lag === 0 && r.match));
    console.log(
      JSON.stringify({
        count,
        observerDelayMs: delay,
        jitterMs: 12,
        matched: samples.length,
        oneOwner: true,
      }),
    );
  } finally {
    for (const ws of peers) ws.close(4004, "Leave");
  }
}
try {
  await Promise.all([play(5), play(6)]);
} finally {
  server.close();
}
