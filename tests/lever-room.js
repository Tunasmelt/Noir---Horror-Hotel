// Script genuine seats at ordinary spawn points. Only input packets go to the server.
import { snapshots } from "../shared/snapshots.js";
import { aimPoint } from "../shared/props.js";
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
              if (p.gesture?.door !== 3) continue;
              const q = display.players[j];
              samples.push({
                close: !!p.gesture.returnCatch,
                lag: q.gesture?.remaining - p.gesture.remaining,
                match:
                  JSON.stringify(aimPoint(s, p)) ===
                  JSON.stringify(aimPoint(display, q)),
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
    await Promise.all([go(2, [2.9, 4.65]), go(3, [2.95, 5.36])]);
    use(2, -Math.PI / 2);
    use(3, -Math.PI / 2);
    await all(
      (s) =>
        s.open[3] &&
        s.players.filter((q) => q.gesture?.door === 3).length === 1,
      "single latch owner",
    );
    await all((s) => s.open[3] && !s.swings?.[3], "open kitchen");
    await go(3, [4, 5.24]);
    use(2, -Math.PI / 2);
    const stamp = snapshot().time;
    await all((s) => s.time < stamp - 0.34, "wait through contact");
    assert.ok(peers.every((c) => c.state.s.open[3] && !c.state.s.swings?.[3]));
    await go(3, [5.2, 5.36]);
    await Promise.all([go(2, [5.35, 4.63]), go(3, [2.8, 5.38])]);
    await all(
      (s) => s.players[2].x > 5 && s.players[3].x < 3.1,
      "opposite crossings",
    );
    use(3, -Math.PI / 2);
    await all((s) => s.swings?.[3]?.blocked, "swing pauses at body");
    await go(2, [7.2, 4.63]);
    await all((s) => !s.open[3] && !s.swings?.[3], "closed kitchen");
    await sleep(delay + 60);
    assert.ok(samples.some((r) => r.close) && samples.some((r) => !r.close));
    assert.ok(samples.every((r) => r.lag === 0 && r.match));
    console.log(
      JSON.stringify({
        count,
        observerDelayMs: delay,
        jitterMs: 12,
        matchedDoorPoses: samples.length,
        oneOwner: true,
        occupiedCloseRejected: true,
        oppositeCrossings: true,
        pausedAtBody: true,
        closedAfterClear: true,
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
