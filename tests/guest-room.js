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
async function play(count, swift) {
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
    const lane = swift ? -4.96 : -8.96,
      desk = swift ? -3.34 : -11.51;
    const cross = async (i) =>
      go(
        i,
        [-7.48, 5],
        [-7.48, -6.23],
        [-8, -6.86],
        [-8, -12.76],
        [lane, -12.76],
      );
    await go(1, [-2.42, 7.52], [-2.86, 5]);
    use(1, Math.PI / 2);
    await all((s) => s.open[1] && !s.swings?.[1], "Room 102 open");
    await cross(1);
    await go(1, [lane, -19.31], [desk, -19.31]);
    use(1, 0);
    await all((s) => s.fixtures?.[swift ? "drawer3" : "drawer2"], "drawer");
    await go(1, [lane, -19.31], [lane, -16.53]);
    use(1, swift ? -Math.PI / 2 : Math.PI / 2);
    await all(
      (s,id) =>
        s.players[1].hidden === (id===s.players[0].id ? -1 : swift ? 5 : 4) &&
        !s.players[1].cover &&
        !s.players[1].light,
      "hide",
    );
    await go(4, [-2.73, 6.52], [-2.73, 5]);
    await cross(4);
    await go(4, [lane, -15.4]);
    await go(0, [-2.74, -8], [-2.74, -5]);
    use(0, Math.PI / 2);
    await all((s) => s.open[0] && !s.swings?.[0], "Room 101 open");
    await go(
      0,
      [-7.57, -5],
      [-7.57, -6.52],
      [-8, -7.4],
      [-8, -12.1],
      [-8.7, -12.1],
      [-8.7, -19.5],
      [lane, -19.5],
      [lane, -17.27],
    );
    use(0, swift ? -Math.PI / 2 : Math.PI / 2);
    await all((s) => s.players[1].caught && !s.players[1].cover, "search");
    use(4, 0);
    await all(
      (s) => !s.players[1].caught && s.players[1].injured > 0,
      "rescue",
    );
    await go(0, [lane, -19.5]);
    await go(4, [lane, -12.77]);
    await go(1, [lane, -13.67]);
    await all((s) => s.players[1].z > -14 && s.players[4].z > -14, "arcade");
    console.log(
      JSON.stringify({
        count,
        room: swift ? 104 : 103,
        events: [
          "drawer",
          "hide",
          "search",
          "capture",
          "rescue",
          "two players left for the arcade",
        ],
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
