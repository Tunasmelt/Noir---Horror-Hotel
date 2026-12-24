// Script genuine seats at ordinary spawn points. Only input packets go to the server.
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
    wait(() => peers.every((c) => c.state?.s && fn(c.state.s,c.state.id)), label);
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
    const order = [0, 4, 5, 1, 2, 3].filter((i) => i < count);
    for (const i of order) {
      if (i === 0) await go(i, [-2.77, -8.21]);
      else
        await go(
          i,
          [-1.93, i > 3 ? 5.9 : 7.34],
          [-1.93, -2.79],
          [-2.77, -4.3],
          [-2.77, -8.21],
        );
      use(i, -0.31);
      await all((s) => s.players[i].x < -30, "arrive " + i);
    }
    let minimum = Infinity;
    for (const c of peers)
      for (const a of c.state.s.players)
        for (const b of c.state.s.players)
          if (a !== b)
            minimum = Math.min(minimum, Math.hypot(a.x - b.x, a.z - b.z));
    assert.ok(minimum >= 0.6);
    const runner = order.at(-1);
    await go(
      runner,
      [snapshot().players[runner].x, 2.35],
      [-45.9, 2.35],
      [-45.9, -3.3],
      [-45, -4.1],
      [-45, -7.98],
      [-41.55, -7.98],
      [-41.55, -12.48],
      [-34.62, -12.48],
    );
    use(runner, 0);
    await all(
      (s,id) => s.players[runner].hidden === (id===s.players[0].id?-1:7) && !s.players[runner].cover,
      "hide",
    );
    await go(order[3], [-40, 1.82], [-42, 2.35]);
    await go(0, [-40, -2.36]);
    use(0, 0);
    await all((s) => s.dark > 0, "dark");
    await go(0, [-42, -2.42]);
    use(runner, 0);
    await all(
      (s) => s.players[runner].hidden == null && !s.players[runner].cover,
      "exit locker",
    );
    await go(
      runner,
      [-33.91, -12.48],
      [-33.91, -8],
      [-35, -8],
      [-35, -2.56],
      [-40, -2.4],
    );
    use(runner, 0);
    await all((s) => !s.dark, "restart");
    await go(runner, [-40, 4.1]);
    use(runner, Math.PI);
    await all((s) => s.players[runner].x > -4, "return lift");
    console.log(
      JSON.stringify({
        count,
        minimumSpacing: minimum.toFixed(2),
        events: [
          "all arrived",
          "boiler loop",
          "locker",
          "power cut",
          "workshop exit",
          "restart",
          "return to reception",
        ],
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
