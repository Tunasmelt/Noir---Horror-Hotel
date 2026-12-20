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
async function play(count, intercept) {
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
    await Promise.all([
      go(3, [2.45, 7.1], [2.57, -3.56], [2.95, -5]),
      go(0, [2.53, -8.12], [2.56, -6.82]),
      go(4, [-2.1, 5.8], [-2.1, -1.65], [-2.5, -1.65]),
    ]);
    use(4, Math.PI / 2);
    await all((s) => s.dim > 13 && !s.dark, "gallery dim");
    use(3, -Math.PI / 2);
    await all((s) => s.open[2] && !s.swings?.[2], "security door");
    await go(3, [6.4, -5], [6.4, -8.2]);
    const stamp = snapshot().time;
    if (!intercept) {
      // The hunter commits to the front entrance. The runner uses the bypass.
      await Promise.all([
        go(0, [2.61, -5.01], [5.4, -5]),
        go(3, [2.73, -8.18]),
      ]);
      use(3, -0.25);
      await all(
        (s) => s.players[3].x === 40 && !s.players[3].caught,
        "lift getaway",
      );
    } else {
      use(0, -Math.PI / 2);
      await all((s) => s.shutter?.drop === 1, "shutter drop");
      // Hold sprint with fresh inputs like a browser. A single packet expires after 400 ms.
      let previous;
      await wait(() => {
        const state = snapshot();
        if (state === previous) return false;
        previous = state;
        if (peers.every((c) => c.state.s.players[3].x < 4.64)) return true;
        send(3, { x: -1, z: 0, yaw: 0, run: true });
        return false;
      }, "stop at closed shutter");
      send(3);
      await sleep(150);
      assert.ok(peers.every((c) => c.state.s.players[3].x >= 4.46 - 1e-6));
      await Promise.all([
        go(0, [2.61, -5]),
        go(3, [6.4, -8.2], [6.4, -5], [3.66, -5]),
      ]);
      use(0, -Math.PI / 2);
      await all(
        (s) =>
          s.players[3].caught && !s.players[3].light && s.shutter.drop === 1,
        "intercept",
      );
    }
    const time = stamp - snapshot().time;
    await all((s) => !s.players[4].gesture, "dimmer release");
    use(4, Math.PI / 2);
    await all((s) => !s.dim && !s.dark, "gallery restored");
    if (intercept)
      await all(
        (s) => s.shutter?.drop === 0 && s.shutter.lock > 0,
        "automatic reopening",
      );
    console.log(
      JSON.stringify({
        count,
        secondsFromSecurity: +time.toFixed(2),
        outcome: intercept
          ? "Shutter blocked sprint, hunter intercepted at front and shutter reopened"
          : "Hunter took front door, runner reached roof by staff passage",
        gallery: "dimmed and restored on all seats",
      }),
    );
  } finally {
    for (const ws of peers) ws.close(4004, "Leave");
  }
}
try {
  await Promise.all([play(5, false), play(6, true)]);
} finally {
  server.close();
}
