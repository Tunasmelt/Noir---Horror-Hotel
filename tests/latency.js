// Real WebSockets on loopback. Inject FIFO latency at both edges, leaving
// simulation, collision, input expiry and acknowledgements on the room server.
import { attachRooms } from "../server/rooms.js";
import { createServer } from "node:http";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import WebSocket from "ws";
import assert from "node:assert/strict";
const server = createServer();
attachRooms(server);
server.listen(0, "127.0.0.1");
await once(server, "listening");
async function wait(until, label) {
  const limit = performance.now() + 9000;
  while (!until()) {
    if (performance.now() > limit)
      throw Error("timed out waiting for " + label);
    await sleep(7);
  }
}
function queue(delay, seed) {
  // Independent timers can fire in reverse order under load. Each socket
  // direction has one FIFO and only its head can be delivered.
  const pending = [];
  function deliver() {
    const wait = pending[0].due - performance.now();
    if (wait > 0) return setTimeout(deliver, Math.ceil(wait));
    pending.shift().cb();
    if (pending.length) deliver();
  }
  let next = 0;
  return (cb) => {
    const now = performance.now();
    seed = (seed + 13) % 25;
    next = Math.max(next + 1, now + delay + (delay ? seed - 12 : 0));
    pending.push({ due: next, cb });
    if (pending.length === 1) deliver();
  };
}
async function round(delay) {
  const peers = [],
    room = randomUUID().slice(0, 6).toUpperCase();
  const all = (fn) => peers.every((c) => fn(c.state));
  try {
    for (let i = 0; i < 6; i++) {
      const ws = new WebSocket(
        "ws://127.0.0.1:" +
          server.address().port +
          "/room/" +
          room +
          (i ? "" : "?create=1"),
      );
      const inbound = queue(delay, i),
        outbound = queue(delay, 3 * i);
      const c = {
        ws,
        seq: 0,
        send(input) {
          const message = JSON.stringify({
            x: 0,
            z: 0,
            yaw: 0,
            light: true,
            seq: ++this.seq,
            ...input,
          });
          outbound(() => {
            if (ws.readyState === 1) ws.send(message);
          });
        },
      };
      peers.push(c);
      ws.on("message", (buf) =>
        inbound(() => {
          c.state = JSON.parse(buf);
        }),
      );
      await once(ws, "open");
    }
    peers[0].send({ start: true, prepare: true });
    await wait(() => all((m) => m?.s?.players.length === 6), "start");
    const round = peers[0].state.loading.round;
    for (const c of peers.slice(0, -1)) c.send({ ready: round });
    await wait(() => all((m) => m.loading?.ready === 5), "last player");
    assert.ok(all((m) => m.s.time === 900));
    peers.at(-1).send({ ready: round });
    await wait(() => all((m) => !m.loading && m.s.time < 900), "countdown");
    const roles = peers[0].state.s.players;
    const seat = (query) =>
      peers.find((c) => c.state.id === roles.find(query).id);
    const hero = seat((q) => q.z === 6.5 && q.x === 0),
      runner = seat((q) => q.z === 8 && q.x === 0),
      hunter = seat((q) => q.hunter);
    const view = (m, c) => m.s.players.find((p) => p.id === c.state.id);
    const begin = performance.now();
    peers.forEach((c, i) =>
      c.send({ light: !!(i % 2), yaw: i * 0.25, pitch: -i * 0.15 }),
    );
    await wait(
      () =>
        peers.every((c) => c.state.ack === c.seq) &&
        all((m) =>
          peers.every((c, i) => {
            const p = view(m, c);
            return (
              p.light === !!(i % 2) &&
              p.yaw === i * 0.25 &&
              p.pitch === -i * 0.15
            );
          }),
        ),
      "six torch owners",
    );
    const received = Math.round(performance.now() - begin);
    runner.send({ z: -1, run: true });
    await wait(
      () => all((m) => Math.abs(view(m, runner).z - 7.1) < 1e-5),
      "blocked sprint",
    );
    runner.send({});
    const timer = setInterval(() => hero.send({ z: -1, run: true }), 42);
    try {
      await wait(() => all((m) => view(m, hero).z <= -5.48), "desk");
    } finally {
      clearInterval(timer);
    }
    // The hunter starts 54 cm from the intended landing. The first
    // acknowledged vault must fail for everyone and must not auto-retry.
    hero.send({ vault: true });
    await wait(() => hero.state.ack === hero.seq, "occupied landing");
    const deniedAt = hero.state.s.time;
    await wait(
      () => all((m) => m.s.time <= deniedAt - 0.12),
      "denial observed",
    );
    assert.ok(
      all((m) => {
        const p = view(m, hero);
        return !p.vault && !p.queuedVault && !p.landings && p.z > -6;
      }),
    );
    // Shift along the back of the desk and leave the vault landing clear.
    hunter.send({ x: 1 });
    await sleep(280);
    hunter.send({});
    await wait(() => hunter.state.ack === hunter.seq, "stop");
    const hx = view(hunter.state, hunter).x;
    assert.ok(hx > 0.53 && hx < 1.36, "hunter offset " + hx);
    assert.ok(all((m) => !view(m, hero).vault && !view(m, hero).landings));
    hero.send({ vault: true });
    await wait(() => all((m) => view(m, hero).landings === 1), "vault");
    hunter.send({ yaw: Math.atan2(hx, -0.54), use: true });
    await wait(
      () =>
        all(
          (m) =>
            view(m, hunter).gesture?.partner === hero.state.id &&
            !view(m, hero).caught,
        ),
      "reach",
    );
    await wait(
      () =>
        all(
          (m) =>
            view(m, hero).caught &&
            !view(m, hero).light &&
            view(m, hunter).gesture?.committed,
        ),
      "capture",
    );
    assert.ok(all((m) => view(m, hero).z === -7.46));
    console.log(
      "PASS | injected RTT " +
        2 * delay +
        " ms | per-leg jitter " +
        (delay ? "±12" : "0") +
        " ms | all seats prepared | six-seat torch consensus " +
        received +
        " ms | blocked sprint, occupied landing denied, clear retry, reach, capture, stow",
    );
  } finally {
    for (const c of peers) c.ws.close(4004, "Leave");
  }
}
try {
  for (const delay of [0, 40, 80, 120]) await round(delay);
} finally {
  server.close();
}
