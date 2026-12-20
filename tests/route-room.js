import { itinerary } from "./itinerary.js";
import { attachRooms } from "../server/rooms.js";
import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import WebSocket from "ws";
import assert from "node:assert/strict";
const server = createServer();
attachRooms(server);
server.listen(0, "127.0.0.1");
await once(server, "listening");
async function walk(count, detour, sign) {
  const code = randomUUID().slice(0, 6).toUpperCase(),
    clients = [],
    route = itinerary(detour, sign, process.env.NOIR_PURSUIT === "1");
  const timeout = Date.now() + 92000;
  try {
    for (let i = 0; i < count; i++) {
      const c = new WebSocket(
        "ws://127.0.0.1:" +
          server.address().port +
          "/room/" +
          code +
          (i ? "" : "?create=1"),
      );
      c.on("message", (bytes) => (c.state = JSON.parse(bytes)));
      clients.push(c);
      await once(c, "open");
    }
    const wait = async (fn) => {
      while (!fn()) {
        assert.ok(Date.now() < timeout, "room timeout");
        await pause(5);
      }
    };
    await wait(() => clients.every((c) => c.state?.count === count));
    const host = clients[0];
    host.send('{"start":true}');
    let previous;
    while (true) {
      await wait(() => host.state.s && host.state.s !== previous);
      const s = (previous = host.state.s);
      if (s.end) break;
      const [p, input] = route.read(s);
      clients.find((c) => c.state.id === p.id).send(JSON.stringify(input));
    }
    const result = route.finish(previous);
    await wait(() => clients.every((c) => c.state.s.end));
    for (const c of clients) {
      assert.deepEqual(c.state.s.found, previous.found);
      assert.equal(c.state.s.sent, true);
      assert.equal(c.state.s.gateAge, 1.35);
      if (result.pursuit) assert.ok(c.state.s.players[4].caught);
      assert.equal(c.state.s.end, "Investigators escaped");
      assert.deepEqual(
        c.state.s.players.map((p) => p.out),
        previous.players.map((p) => p.out),
      );
    }
    console.log(JSON.stringify(result));
  } finally {
    for (const c of clients) c.close(4004, "Leave");
  }
}
try {
  await Promise.all([walk(5, false, -1), walk(6, true, 1)]);
} finally {
  server.close();
}
