import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import WebSocket from "ws";
import { attachRooms } from "../server/rooms.js";
async function room(t, count, options = {}) {
  const server = createServer();
  attachRooms(server, options);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const peers = [];
  t.after(() => {
    for (const c of peers) c.terminate();
    server.close();
  });
  for (let i = 0; i < count; i++) {
    const c = new WebSocket(
      "ws://127.0.0.1:" +
        server.address().port +
        "/room/LOAD16" +
        (i ? "" : "?create=1"),
    );
    peers.push(c);
    c.on("message", (m) => (c.state = JSON.parse(m)));
    await once(c, "open");
  }
  const host = peers[0];
  const wait = async (fn) => {
    while (!fn(host.state)) await once(host, "message", { signal: t.signal });
    return host.state;
  };
  host.send(JSON.stringify({ start: true, prepare: true }));
  await wait((d) => d?.s);
  return { peers, host, wait };
}
for (const count of [5, 6])
  test(
    count +
      " seats wait for all rigs, reject stale readiness and discard early inputs",
    { timeout: 10000 },
    async (t) => {
      const { peers, host, wait } = await room(t, count);
      const { loading, s } = host.state;
      assert.ok(loading);
      const ready = JSON.stringify({ ready: loading.round });
      for (const c of peers.slice(0, -1)) {
        c.send(ready);
        c.send(ready);
      }
      peers.at(-1).send(JSON.stringify({ ready: "previous" }));
      const hold = await wait((d) => d.loading.ready === count - 1);
      assert.equal(hold.s.time, 900);
      assert.equal(hold.loading.seconds, 0);
      peers.at(-1).send(ready);
      await wait((d) => d.loading?.seconds > 0);
      host.send(JSON.stringify({ seq: 5, yaw: 0, x: 0, z: -1, use: true }));
      const live = await wait((d) => !d.loading);
      assert.equal(live.ack, 0);
      assert.deepEqual(
        live.s.players.map((p) => [p.x, p.z]),
        s.players.map((p) => [p.x, p.z]),
      );
      assert.ok(live.s.time < 900);
    },
  );
test(
  "stalled preparation returns everyone to lobby",
  { timeout: 6000 },
  async (t) => {
    const { host, wait } = await room(t, 2, { prepareMs: 360 });
    assert.ok(host.state.loading);
    const end = await wait((d) => d.s.end);
    assert.match(end.s.end, /Loading timed out/);
    assert.equal(end.s.time, 900);
    const order = end.s.players.map((p) => p.id);
    host.send(JSON.stringify({ start: true, prepare: true }));
    const retry = await wait((d) => d.loading);
    assert.deepEqual(
      retry.s.players.map((p) => p.id),
      order,
    );
  },
);
