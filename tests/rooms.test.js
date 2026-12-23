import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import WebSocket from "ws";
import { attachRooms } from "../server/rooms.js";
import { completedRound } from "../src/roundDebrief.js";

test(
  "a dropped player pauses the clock, resumes the same slot, or expires",
  { timeout: 7000 },
  async (t) => {
    const server = createServer(),
      peers = [];
    attachRooms(server, { grace: 1150 });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => {
      peers.forEach((c) => c.terminate());
      server.close();
    });
    const url = "ws://127.0.0.1:" + server.address().port + "/room/TEST06";
    function connect(query = "", token) {
      const w = new WebSocket(
        url + query,
        token ? "resume." + token : undefined,
      );
      peers.push(w);
      w.on("message", (m) => (w.data = JSON.parse(m)));
      return w;
    }
    async function wait(socket, predicate) {
      while (!predicate(socket.data))
        await once(socket, "message", { signal: t.signal });
      return socket.data;
    }
    const host = connect("?create=1");
    await wait(host, (d) => d?.count === 1);
    const guest = connect();
    await wait(host, (d) => d?.count === 2);
    host.send(JSON.stringify({ start: true }));
    const joined = await wait(guest, (d) => d?.s);
    const self = (d) => d.s.players.find((p) => p.id === d.id);
    guest.send(JSON.stringify({ x: 0, z: -1, yaw: 0, seq: 7 }));
    await wait(guest, (d) => d?.ack === 7);
    guest.terminate();
    const pause = await wait(host, (d) => d?.paused);
    const invalid = connect("", "wrong");
    const [status] = await once(invalid, "close");
    assert.equal(status, 4005);
    await once(host, "message");
    assert.equal(host.data.s.time, pause.s.time);
    const again = connect("", joined.token);
    const resumed = await wait(again, (d) => d?.s && !d.paused);
    assert.equal(resumed.id, joined.id);
    const before = pause.s.players.find((p) => p.id === joined.id);
    for (const key of ["role", "x", "z", "energy"])
      assert.equal(self(resumed)[key], before[key]);
    again.terminate();
    const result = await wait(host, (d) => d?.s?.end);
    assert.match(result.s.end, /Player left/);
    assert.equal(result.count, 1);
    const debrief = completedRound(result.s, result.id);
    assert.equal(debrief.players, 2);
    assert.equal(debrief.round.result, "Interrupted");
    assert.equal(debrief.round.investigators, 1);
    assert.ok(!JSON.stringify(debrief).includes(result.token));
  },
);
