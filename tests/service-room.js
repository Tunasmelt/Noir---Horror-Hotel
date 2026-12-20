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
    const east = -Math.PI / 2;
    await go(3, [2.45, 7.1], [2.56, -3.5], [2.95, -5]);
    use(3, east);
    await all((s) => s.open[2] && !s.swings?.[2], "open Security");
    await go(3, [6.55, -5], [6.55, -6.38], [11.52, -6.38], [11.52, -5.32]);
    use(3, east);
    await all((s) => s.players[3].camera === "linen", "watch");
    await go(
      2,
      [2.31, 7.79],
      [2.56, -5],
      [6.5, -5],
      [6.5, -12],
      [10.3, -12],
      [10.3, -16.67],
      [11.15, -16.67],
    );
    use(2, east);
    await all((s) => s.spin > 8, "spin");
    await Promise.all([
      go(2, [11.04, -19.48], [15.42, -19.48]),
      go(0, [2.7, -8.15], [6.5, -8.15], [6.5, -12]),
    ]);
    await all(
      (s) => s.players[2].x > 14 && s.players[3].camera === "linen",
      "in view",
    );
    if (intercept) {
      await Promise.all([
        go(0, [13.48, -12]),
        go(2, [15.42, -12], [14.48, -12]),
      ]);
      use(0, east);
      await all((s) => s.players[2].caught, "intercept");
    } else {
      await Promise.all([
        go(0, [10.3, -12], [10.3, -17.5]),
        go(
          2,
          [15.42, -12],
          [6.5, -12],
          [6.5, -5],
          [7.5, -5],
          [7.5, 4.16],
          [11.29, 4.16],
        ),
      ]);
      await go(0, [10.3, -12], [6.5, -12], [6.5, -8.2], [-2.77, -8.2]);
      use(0, -0.31);
      await all((s) => s.players[0].x === -40, "basement lift");
      await go(0, [-40, -2.35]);
      use(2, -1.98);
      await all((s) => s.hood > 6 && !s.players[2].caught, "kitchen escape");
    }
    if (intercept) {
      use(3, east);
      await all((s) => !s.players[3].camera, "stop watching");
    } else {
      await all(
        (s) => s.players[3].camera === "linen" && s.hood > 5,
        "motors and camera online",
      );
      use(0, 0);
      await all(
        (s) => s.dark > 0 && !s.hood && !s.players[3].camera,
        "shared power cut",
      );
    }
    console.log(
      JSON.stringify({
        count,
        watch: "Linen CCTV",
        washer: true,
        result: intercept
          ? "captured at Arcade entrance"
          : "escaped to kitchen and started extractor, blackout stopped fan and CCTV",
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
