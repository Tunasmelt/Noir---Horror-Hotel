// Independent server process, real sockets. All clients are local and scripted.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import WebSocket from "ws";
const port = Number(process.env.STRESS_PORT || 3498);
const server = spawn(process.execPath, ["server/index.js"], {
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "pipe", "inherit"],
});
const actions = [],
  interrupted = [],
  gaps = [],
  clients = [];
let isolation = true,
  valid = true,
  packets = 0,
  bytes = 0;
async function wait(check, stage) {
  const end = Date.now() + 15000;
  while (!check()) {
    assert.ok(Date.now() < end, stage);
    await sleep(15);
  }
}
async function connect(c, resume = false) {
  const url =
    "ws://127.0.0.1:" +
    port +
    "/room/" +
    c.room.code +
    (c.index === 0 && !resume ? "?create=1" : "");
  const ws = (c.ws = resume
    ? new WebSocket(url, "resume." + c.data.token)
    : new WebSocket(url));
  // The disconnected peer never receives the room's pause packet.
  // Count pending pre-disconnect inputs separately from live socket traffic.
  if (resume) {
    const now = performance.now();
    for (const t of c.sent.values()) interrupted.push(now - t);
    c.sent.clear();
  }
  c.last = null;
  ws.on("message", (buf) => {
    if (ws !== c.ws) return;
    const now = performance.now(),
      d = (c.data = JSON.parse(buf));
    if (!d.s) return;
    if (d.loading) {
      c.start = d.s.players.find((p) => p.id === c.id);
      if (c.prepared !== d.loading.round) {
        ws.send(JSON.stringify({ ready: d.loading.round }));
        c.prepared = d.loading.round;
      }
      return;
    }
    packets++;
    bytes += buf.length;
    if (c.last != null && !d.paused) gaps.push(now - c.last);
    c.last = d.paused ? null : now;
    if (d.paused) {
      c.sent.clear();
      return;
    }
    if (c.sent.has(d.ack)) {
      actions.push(now - c.sent.get(d.ack));
      c.sent.delete(d.ack);
      c.ack = d.ack;
    }
    if (
      d.s.players.length !== c.room.ids.size ||
      !d.s.players.every((p) => c.room.ids.has(p.id))
    )
      isolation = false;
    for (const p of d.s.players) {
      if (
        !Number.isFinite(p.x + p.z + p.yaw + p.pitch) ||
        p.energy < 0 ||
        p.energy > 100
      )
        valid = false;
      if (p.id === c.id && Math.hypot(p.x - c.start.x, p.z - c.start.z) > 0.25)
        c.moved = true;
    }
  });
  await once(ws, "open");
}
async function group(n) {
  const room = { code: randomUUID().slice(0, 6).toUpperCase(), members: [] };
  for (let i = 0; i < n; i++) {
    const c = { index: i, room, seq: 0, sent: new Map() };
    clients.push(c);
    room.members.push(c);
    await connect(c);
  }
  await wait(() => room.members.every((c) => c.data?.count === n), "join");
  room.ids = new Set(room.members.map((c) => (c.id = c.data.id)));
  return room;
}
function stats(a) {
  a.sort((a, b) => a - b);
  return {
    samples: a.length,
    p50: +a[Math.floor(a.length * 0.5)].toFixed(1),
    p95: +a[Math.floor(a.length * 0.95)].toFixed(1),
    p99: +a[Math.floor(a.length * 0.99)].toFixed(1),
    max: +a.at(-1).toFixed(1),
  };
}
let loop;
try {
  await once(server.stdout, "data");
  const rooms = await Promise.all(
    Array.from({ length: 8 }, (_, j) => group(5 + (j % 2))),
  );
  for (const r of rooms)
    r.members[0].ws.send(JSON.stringify({ start: true, prepare: true }));
  await wait(() => clients.every((c) => c.data.s?.time < 900), "countdown");
  const begin = performance.now();
  loop = setInterval(() => {
    for (const c of clients) {
      if (c.ws.readyState !== 1 || c.data.paused) continue;
      const seq = ++c.seq,
        t = seq + c.index * 11;
      c.sent.set(seq, performance.now());
      c.sent.delete(seq - 60);
      c.ws.send(
        JSON.stringify({
          seq,
          x: t % 64 < 32 ? 1 : -1,
          z: -1,
          yaw: Math.sin(t * 0.042) * 2.7,
          pitch: 0.35 * Math.sin(t * 0.1),
          run: t % 100 < 50,
          light: t % 80 < 40,
          use: t % 53 === 0,
          vault: t % 73 === 0,
        }),
      );
    }
  }, 40);
  await sleep(6000);
  const peer = rooms[0].members.at(-1),
    host = rooms[0].members[0],
    control = rooms[1].members[0];
  peer.ws.terminate();
  await wait(() => host.data.paused, "pause");
  const held = host.data.s.time,
    running = control.data.s.time;
  await sleep(900);
  assert.equal(host.data.s.time, held);
  assert.ok(control.data.s.time < running - 0.4);
  await connect(peer, true);
  await wait(() => !host.data.paused && peer.data.s.time < held, "resume");
  assert.equal(peer.data.id, peer.id);
  await sleep(process.env.SOAK === "1" ? 54000 : 11000);
  clearInterval(loop);
  await wait(
    () => clients.every((c) => c.ack === c.seq),
    "final acknowledgements",
  );
  assert.ok(isolation, "cross-room player");
  assert.ok(valid, "player state");
  assert.ok(clients.every((c) => c.moved && !c.data.s.end));
  const elapsed = (performance.now() - begin) / 1000;
  console.log(
    JSON.stringify(
      {
        rooms: rooms.length,
        clients: clients.length,
        seconds: +elapsed.toFixed(2),
        inputs: clients.reduce((n, c) => n + c.seq, 0),
        packets,
        bytes,
        isolation,
        valid,
        rejoined: true,
        allMoved: true,
        lastInputsAcknowledged: true,
        unaffectedRoomHz: +(
          ((900 - control.data.s.time) * 25) /
          elapsed
        ).toFixed(2),
        snapshotGapMs: stats(gaps),
        inputToAckMs: stats(actions),
        pendingAtRejoinMs: interrupted.map(ms => +ms.toFixed(1)),
      },
      null,
      2,
    ),
  );
} finally {
  clearInterval(loop);
  for (const c of clients) c.ws.terminate();
  server.kill();
}
