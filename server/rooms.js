import { assign } from "./rotation.js";
import { assemble, assemblyTick } from "./assembly.js";
import { WebSocketServer } from "ws";
import { randomUUID } from "node:crypto";
import { move } from "../shared/movement.js";
import { start, active, action, resolve } from "../shared/match.js";

function remove(r, seat) {
  r.clients.delete(seat.id);
  if (r.game && !r.game.end) r.game.end = "Player left — restart round";
}
function message(r, seat, raw, prepareMs) {
  let k;
  try {
    k = JSON.parse(raw);
  } catch {
    return;
  }
  if (
    k?.start &&
    r.clients.size >= 2 &&
    (!r.game || r.game.end) &&
    r.clients.values().next().value === seat
  ) {
    if ([...r.clients.values()].some((c) => !c.ws)) return;
    r.game = start(assign(r, [...r.clients.keys()]));
    delete r.preparing;
    if (k.prepare === true) assemble(r, randomUUID(), Date.now() + prepareMs);
    // First WebGL compilation can stall browser networking during a cold load.
    // This only affects heartbeat timeouts. Explicit socket closes still pause immediately.
    r.loadingUntil = Date.now() + 90000;
    for (const c of r.clients.values()) {
      c.input = null;
      c.ack = 0;
    }
    return;
  }
  if (r.preparing) {
    if (k?.ready === r.preparing.round) r.preparing.ready.add(seat.id);
    return;
  }
  if (
    !Number.isFinite(k?.yaw) ||
    ![-1, 0, 1].includes(k.x) ||
    ![-1, 0, 1].includes(k.z)
  )
    return;
  seat.input = {
    seq: Number.isSafeInteger(k.seq) ? k.seq : 0,
    x: k.x,
    z: k.z,
    yaw: k.yaw,
    pitch: Number.isFinite(k.pitch)
      ? Math.max(-1.54, Math.min(1.3, k.pitch))
      : 0,
    lean: [-1, 1].includes(k.lean) ? k.lean : 0,
    low: !!k.low,
    run: !!k.run,
    light: !!k.light,
    use: !!(k.use || seat.input?.use),
    vault: !!(k.vault || seat.input?.vault),
  };
  seat.last = Date.now();
}
function simulate(r, now) {
  const s = r.game;
  for (const p of s.players) {
    const seat = r.clients.get(p.id),
      k = seat.input;
    if (k) seat.ack = k.seq;
    if (!active(p) || !k || (!p.vault && now - seat.last > 400)) {
      p.boost = 0;
      p.motion = p.caught ? "Captured" : "Idle";
      continue;
    }
    move(s, p, k, 0.04);
    if (k.use) action(s, p)?.[1]();
    k.use = k.vault = false;
  }
  resolve(s, 0.04);
}
export function attachRooms(server, { grace = 15000, prepareMs = 90000 } = {}) {
  const rooms = new Map();
  let seq = 0;
  const wss = new WebSocketServer({ noServer: true, maxPayload: 512 });
  server.on("upgrade", (req, socket, head) => {
    if (!req.url.startsWith("/room/")) return;
    wss.handleUpgrade(req, socket, head, (ws) =>
      wss.emit("connection", ws, req),
    );
  });
  wss.on("connection", (ws, req) => {
    ws.on("error", () => ws.terminate());
    const [code, query] = req.url.slice(6).split("?");
    const create = query === "create=1";
    if (!/^[A-Z0-9]{6}$/.test(code)) return ws.close(4000, "Invalid code");
    if (create && rooms.has(code))
      return ws.close(4002, "Room code in use. Create a new room.");
    if (!create && !rooms.has(code))
      return ws.close(4003, "Room not found. Check the invite code.");
    const r = rooms.get(code) || { clients: new Map() };
    let seat;
    if (ws.protocol) {
      seat = [...r.clients.values()].find(
        (c) => "resume." + c.token === ws.protocol,
      );
      if (!seat || seat.until < Date.now() || !r.game || r.game.end)
        return ws.close(4005, "Reconnect window ended.");
      const old = seat.ws;
      seat.ws = null;
      old?.terminate();
    } else {
      if (r.clients.size >= 6 || (r.game && !r.game.end))
        return ws.close(4001, "Room full or playing");
      seat = { id: ++seq, ack: 0, token: randomUUID() };
      r.clients.set(seat.id, seat);
      rooms.set(code, r);
    }
    Object.assign(seat, { ws, input: null, until: Infinity, pong: Date.now() });
    ws.on("pong", () => (seat.pong = Date.now()));
    ws.on("message", (raw) => {
      if (seat.ws !== ws) return;
      seat.pong = Date.now();
      message(r, seat, raw, prepareMs);
    });
    ws.on("close", (status) => {
      if (seat.ws !== ws) return;
      seat.ws = null;
      seat.input = null;
      if (status !== 4004 && r.game && !r.game.end) {
        seat.until = Date.now() + grace;
        for (const c of r.clients.values()) c.input = null;
      } else remove(r, seat);
      if (!r.clients.size) rooms.delete(code);
    });
  });
  const heartbeat = setInterval(() => {
    for (const r of rooms.values())
      for (const c of r.clients.values()) {
        if (!c.ws) continue;
        if (Date.now() - c.pong > (Date.now() < r.loadingUntil ? 30000 : 9000))
          c.ws.terminate();
        else c.ws.ping();
      }
  }, 3000);
  const tick = setInterval(() => {
    const now = Date.now();
    for (const [code, r] of rooms) {
      for (const c of r.clients.values())
        if (!c.ws && now >= c.until) remove(r, c);
      if (r.game?.end)
        for (const c of r.clients.values()) if (!c.ws) remove(r, c);
      if (!r.clients.size) {
        rooms.delete(code);
        continue;
      }
      const paused = [...r.clients.values()].some((c) => !c.ws);
      const loading = assemblyTick(r, now, paused);
      if (!loading && !paused && r.game && !r.game.end) simulate(r, now);
      // All seats see the same simulation tick. Serialize the heavy payload
      // once while keeping acknowledgements and reconnect tokens per seat.
      const shared=JSON.stringify({count:r.clients.size,s:r.game,paused,loading});
      const prefix=shared.slice(0,-1)+",";
      const host=r.clients.values().next().value;
      for (const c of r.clients.values()) {
        if (!c.ws || c.ws.readyState !== 1 || c.ws.bufferedAmount >= 32768)
          continue;
        const personal=JSON.stringify({id:c.id,host:host===c,ack:c.ack,token:c.token});
        c.ws.send(prefix+personal.slice(1));
      }
    }
  }, 40);
  server.once("close", () => {
    clearInterval(tick);
    clearInterval(heartbeat);
  });
}
