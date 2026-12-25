import { integrityGuard, hunterView } from "./antiCheat.js";
import { assign } from "./rotation.js";
import { assemble, assemblyTick } from "./assembly.js";
import { WebSocketServer } from "ws";
import { randomBytes, randomUUID } from "node:crypto";
import { createBotController } from "../shared/bots.js";
import { move } from "../shared/movement.js";
import { start, active, action, resolve } from "../shared/match.js";
import { decodePacket } from "./protocol.js";
import { bucket, upgradeGate, allowedOrigin, rejectUpgrade } from "./limits.js";

function remove(r, seat, now = Date.now()) {
  if (!r.clients.delete(seat.id)) return;
  if (r.game && !r.game.end) {r.game.end = "Player left — restart round";r.adminPaused=false;}
  r.lobbySince = now;
  r.startError=null;
}

const botCount = r => r.game && !r.game.end ? r.game.players.filter(p=>p.bot).length : 0;
function message(r, seat, k, prepareMs, counters, remainingBots) {
  if (k.kind === "bots") {
    if (r.clients.values().next().value!==seat || r.game && !r.game.end) return;
    r.fillBots=k.fillBots;
    r.difficulty=k.difficulty;
    r.startError=null;
    return;
  }
  if (k.kind === "start") {
    if ((!r.fillBots && r.clients.size < 2) || r.game && !r.game.end ||
        r.clients.values().next().value !== seat ||
        [...r.clients.values()].some(c => !c.ws)) return;
    const count=r.fillBots?6-r.clients.size:0;
    if(count>remainingBots()){
      r.startError="Not enough AI capacity. Wait for another round to end or turn off bot fill.";
      return;
    }
    r.startError=null;
    // Negative IDs are internal actor IDs, never allocated to sockets.
    const ids=[...r.clients.keys(),...Array.from({length:count},(_,i)=>-1-i)];
    r.game = start(assign(r, ids));
    for(const p of r.game.players)if(p.id<0)p.bot=true;
    r.botStep=count?createBotController(r.game,r.difficulty):null;
    if(count)r.game.botDifficulty=r.difficulty;
    r.lobbySince = null;
    r.adminPaused = false;
    delete r.preparing;
    if (k.prepare) assemble(r, randomUUID(), Date.now() + prepareMs);
    // Allow cold graphics preparation while preserving immediate close handling.
    r.loadingUntil = Date.now() + 90000;
    for (const c of r.clients.values()) {
      c.input = null;
      c.ack = c.lastSeq = 0;
    }
    return;
  }
  if (r.preparing) {
    if (k.kind === "ready" && k.round === r.preparing.round)
      r.preparing.ready.add(seat.id);
    return;
  }
  if (k.kind !== "input" || !r.game || r.game.end || r.adminPaused ||
      [...r.clients.values()].some(c => !c.ws)) return;
  if (k.seq && k.seq <= seat.lastSeq || !k.seq && seat.lastSeq) {
    counters.staleInputs++;
    return "replay";
  }
  if (k.seq) seat.lastSeq = k.seq;
  const { kind, ...input } = k;
  seat.input = {
    ...input,
    use: !!(input.use || seat.input?.use),
    vault: !!(input.vault || seat.input?.vault),
  };
  seat.last = Date.now();
}

function simulate(r, now) {
  const s = r.game;
  for (const p of s.players) {
    if(p.bot){r.botStep(p,.04);continue;}
    const seat = r.clients.get(p.id), k = seat.input;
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

export function attachRooms(server, {
  grace = 15000, prepareMs = 90000,
  maxRooms = 64, maxSeats = maxRooms * 6, maxBots = Math.min(30,maxRooms*5), transportReserve = 16,
  lobbyIdleMs = 1800000, inputRate = 80, inputBurst = 120,
  invalidLimit = 8, slowMs = 10000,
  upgradeOptions = {}, origins = new Set(), allowOtherUpgrades = false, access = null,
} = {}) {
  const rooms = new Map(), gate = upgradeGate(upgradeOptions);
  const counters = { rejectedUpgrades: 0, rejectedJoins: 0, invalidMessages: 0,
    staleInputs: 0, rateKicks: 0, invalidKicks: 0, integrityKicks: 0, replayKicks: 0, expiredRooms: 0, slowPeers: 0 };
  let seq = 0, closing = false, admissionPaused = false;
  const wss = new WebSocketServer({ noServer: true, autoPong: false, maxPayload: 512, perMessageDeflate: false });
  const occupied = () => [...rooms.values()].reduce((sum, r) => sum + r.clients.size, 0);
  const usedBots = () => [...rooms.values()].reduce((sum,r)=>sum+botCount(r),0);
  function reject(ws, code, reason) {
    counters.rejectedJoins++;
    ws.close(code, reason);
  }
  function kick(r, seat, ws, code, reason) {
    // Release immediately even if the offending transport never acknowledges
    // the close frame. The room cannot be held hostage by a condemned seat.
    seat.ws = null;
    seat.input = null;
    remove(r, seat);
    ws.close(code, reason);
  }
  server.on("upgrade", (req, socket, head) => {
    if (!req.url?.startsWith("/room/")) {
      if (!allowOtherUpgrades) rejectUpgrade(socket, 404, "Not Found");
      return;
    }
    const deny = (status, reason) => {
      counters.rejectedUpgrades++;
      rejectUpgrade(socket, status, reason);
    };
    if (closing) return deny(503, "Service Unavailable");
    if (!gate.allow(req.socket.remoteAddress || "unknown")) return deny(429, "Too Many Requests");
    if (!allowedOrigin(req.headers.origin, req.headers.host, origins)) return deny(403, "Forbidden");
    const session = access?.upgrade(req);
    if (access && !session) return deny(403, "Forbidden");
    if (wss.clients.size >= maxSeats + transportReserve) return deny(503, "Service Unavailable");
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req, session));
  });
  wss.on("connection", (ws, req, session) => {
    ws.on("error", () => ws.terminate());
    const path = /^\/room\/([A-Z0-9]{6})(\?create=1)?$/.exec(req.url);
    if (!path) return reject(ws, 4000, "Invalid code or request");
    const [, code, query] = path, create = !!query;
    const existing = rooms.get(code);
    if (session?.guestRoom && (create || existing?.roomId !== session.guestRoom))
      return reject(ws, 4003, "This guest pass only opens the original room.");
    if (create && existing) return reject(ws, 4002, "Room code in use. Create a new room.");
    if (!create && !existing) return reject(ws, 4003, "Room not found. Check the invite code.");
    if (create && ws.protocol) return reject(ws, 4005, "Invalid reconnect request");
    if (create && admissionPaused) return reject(ws, 4015, "New rooms temporarily paused.");
    if (create && rooms.size >= maxRooms) return reject(ws, 4007, "Host room limit reached. Try again later.");
    const r = existing || { roomId: randomUUID(), clients: new Map(), lobbySince: Date.now(), fillBots:false, difficulty:"normal" };
    let seat;
    if (ws.protocol) {
      seat = [...r.clients.values()].find(c => "resume." + c.token === ws.protocol);
      if (!seat || (access && seat.session !== session) || seat.until < Date.now() || !r.game || r.game.end)
        return reject(ws, 4005, "Reconnect window ended.");
      const old = seat.ws;
      seat.ws = null;
      old?.terminate();
    } else {
      if (r.clients.size >= 6 || r.game && !r.game.end)
        return reject(ws, 4001, "Room full or playing");
      if (occupied() >= maxSeats) return reject(ws, 4007, "Host player limit reached. Try again later.");
      seat = { id: ++seq, ack: 0, lastSeq: 0, token: randomUUID(),
        limit: bucket(inputRate, inputBurst), guard: integrityGuard(invalidLimit), session };
      r.clients.set(seat.id, seat);
      r.startError=null;
      r.lobbySince = Date.now();
      rooms.set(code, r);
    }
    Object.assign(seat, { ws, input: null, until: Infinity, pong: Date.now(), slowSince: null });
    function consume() {
      if (seat.ws !== ws) return false;
      if (access && !access.valid(seat.session)) {
        kick(r, seat, ws, 4012, "Access expired. Reload to sign in.");
        return false;
      }
      if (!seat.limit.take(performance.now())) {
        counters.rateKicks++;
        kick(r, seat, ws, 4008, "Input rate exceeded. Rejoin the room.");
        return false;
      }
      return true;
    }
    ws.on("pong", () => { if (consume()) seat.pong = Date.now(); });
    ws.on("ping", data => { if (consume()) ws.pong(data); });
    ws.on("message", (raw, binary) => {
      if (!consume()) return;
      const packet = decodePacket(raw, binary);
      if (!packet) counters.invalidMessages++;
      else seat.pong=Date.now();
      const reason=packet?message(r,seat,packet,prepareMs,counters,()=>maxBots-usedBots()):"invalid";
      if(reason && seat.guard(reason)){
        counters.integrityKicks++;
        if(reason==="replay")counters.replayKicks++;
        else counters.invalidKicks++;
        kick(r,seat,ws,4009,"Repeated invalid or replayed inputs. Rejoin the room.");
      }
    });
    ws.on("close", (status) => {
      if (seat.ws !== ws || rooms.get(code) !== r) return;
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
    gate.sweep(performance.now());
    const now = Date.now();
    for (const r of rooms.values())
      for (const c of r.clients.values()) {
        if (c.ws?.readyState !== 1) continue;
        if (access && !access.valid(c.session)) {
          kick(r, c, c.ws, 4012, "Access expired. Reload to sign in.");
          continue;
        }
        if (now - c.pong > (now < r.loadingUntil ? 30000 : 9000))
          c.ws.terminate();
        else c.ws.ping();
      }
  }, 3000);

  const tick = setInterval(() => {
    const now = Date.now();
    for (const [code, r] of rooms) {
      for (const c of r.clients.values())
        if (!c.ws && now >= c.until) remove(r, c, now);
      if (r.game?.end)
        for (const c of r.clients.values()) if (!c.ws) remove(r, c, now);
      if (!r.clients.size) {
        rooms.delete(code);
        continue;
      }
      if (!r.game || r.game.end) {
        r.lobbySince ??= now;
        if (now - r.lobbySince >= lobbyIdleMs) {
          rooms.delete(code);
          counters.expiredRooms++;
          for (const c of r.clients.values()) {
            const ws = c.ws;
            c.ws = null;
            ws?.close(4006, "Room expired. Create a new room.");
          }
          r.clients.clear();
          continue;
        }
      }
      const paused = !!r.adminPaused || [...r.clients.values()].some(c => !c.ws);
      const loading = assemblyTick(r, now, paused);
      if (!loading && !paused && r.game && !r.game.end) simulate(r, now);
      // Serialize one common view and at most one restricted view. Private acknowledgement and token
      // fields are appended independently for each admitted client.
      const packet = { count: r.clients.size, fillBots:r.fillBots, difficulty:r.difficulty, startError:r.startError, s: r.game, paused, operatorPaused: !!r.adminPaused, loading };
      const prefix = JSON.stringify(packet).slice(0,-1)+",";
      const hunter=r.game?.players[0];
      const restricted=hunter&&!hunter.bot&&!r.game.end
        ? JSON.stringify({...packet,s:hunterView(r.game)}).slice(0,-1)+",":prefix;
      const host = r.clients.values().next().value;
      for (const c of r.clients.values()) {
        if (c.ws?.readyState !== 1) continue;
        if (access && !access.valid(c.session)) {
          kick(r, c, c.ws, 4012, "Access expired. Reload to sign in.");
          continue;
        }
        if (c.ws.bufferedAmount >= 32768) {
          c.slowSince ??= now;
          if (now - c.slowSince >= slowMs) {
            counters.slowPeers++;
            c.ws.terminate();
          }
          continue;
        }
        c.slowSince = null;
        const personal = JSON.stringify({ id: c.id, host: host === c, ack: c.ack, token: c.token });
        c.ws.send((c.id===hunter?.id?restricted:prefix) + personal.slice(1));
      }
    }
  }, 40);

  server.once("close", () => {
    clearInterval(tick);
    clearInterval(heartbeat);
    for (const ws of wss.clients) ws.terminate();
    wss.close();
    rooms.clear();
  });
  // Passes belong to this lobby instance, even if its code is later reused.
  function available(r) {
    return r && !closing && r.clients.size < 6 && (!r.game || r.game.end);
  }
  return {
    hasRoom(code,id) { return rooms.get(code)?.roomId === id; },
    issuePass(code, session, now) {
      const r = rooms.get(code);
      if (!available(r) || !session || session.guestRoom ||
          r.clients.values().next().value?.session !== session) return null;
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const pass = Array.from(randomBytes(12), b => alphabet[b % 32]).join("");
      r.invite = {pass, issuer:session, expires:now+600000, remaining:5};
      return pass;
    },
    redeemPass(pass, now) {
      if (!/^[A-Z2-9]{12}$/.test(pass)) return null;
      for (const [code,r] of rooms) {
        const invite = r.invite;
        if (invite?.pass !== pass || !available(r) || invite.expires <= now ||
            !invite.remaining || !access.valid(invite.issuer) ||
            r.clients.values().next().value?.session !== invite.issuer) continue;
        invite.remaining--;
        return {guestRoom:r.roomId, code};
      }
      return null;
    },
    drain() {
      closing = true;
      clearInterval(tick);
      clearInterval(heartbeat);
      const peers = [...wss.clients];
      return Promise.all(peers.map(ws => new Promise(resolve => {
        const timer = setTimeout(() => { ws.terminate(); resolve(); }, 1000);
        ws.once("close", () => { clearTimeout(timer); resolve(); });
        ws.close(4013, "Server restarting. Reload and rejoin.");
      })));
    },
    // Private operator surface. No session tokens, addresses or raw
    // gameplay coordinates are exposed. These operations use the same
    // removal and end-state semantics as player departure.
    adminRooms() {
      return [...rooms.entries()].map(([code,r])=>({
        code, state: r.game?.end ? "Ended" : r.adminPaused ? "Paused by operator" : r.preparing ? "Preparing" :
          r.game ? ([...r.clients.values()].some(c=>!c.ws)?"Reconnecting":"Playing") : "Lobby",
        time: r.game&&!r.game.end ? Math.ceil(r.game.time) : null,
        result:r.game?.end||null, paused:!!r.adminPaused, records:r.game?.found.length??0, sent:!!r.game?.sent,
        fillBots:r.fillBots,difficulty:r.difficulty,
        bots:botCount(r),
        seats:[...r.clients.values()].map(c=>({
          id:c.id,connected:!!c.ws,host:r.clients.values().next().value===c,
          role:r.game?.players.find(p=>p.id===c.id)?.role||null
        })).concat(r.game&&!r.game.end?r.game.players.filter(p=>p.bot).map(p=>({
          id:p.id,role:p.role,bot:true,connected:false,host:false
        })):[])
      }));
    },
    adminAction(command) {
      const {action,code,seat,paused}=command;
      if(action==="admission"){admissionPaused=paused;return true;}
      const r=rooms.get(code);if(!r)return false;
      if(action==="pause"){
        if(!r.game||r.game.end)return false;
        r.adminPaused=paused;
        for(const c of r.clients.values())c.input=null;
        return true;
      }
      if(action==="end"){
        if(!r.game||r.game.end)return false;
        r.game.end="Round interrupted by operator";r.adminPaused=false;delete r.preparing;r.lobbySince=Date.now();
        for(const c of r.clients.values())c.input=null;
        return true;
      }
      if(action==="kick"){
        const c=r.clients.get(seat);if(!c)return false;
        if(c.ws)kick(r,c,c.ws,4014,"Removed by the host operator.");
        else remove(r,c);
        if(!r.clients.size)rooms.delete(code);
        return true;
      }
      if(action==="close"){
        rooms.delete(code);
        for(const c of r.clients.values()){
          const ws=c.ws;c.ws=null;c.input=null;ws?.close(4014,"Room closed by the host operator.");
        }
        r.clients.clear();return true;
      }
      return false;
    },
    stats() {
      const groups = [...rooms.values()];
      const seats = groups.flatMap(r => [...r.clients.values()]);
      return { ok: true, rooms: groups.length,
        activeRounds: groups.filter(r => r.game && !r.game.end).length,
        seats: seats.length, bots:usedBots(), reservedSeats: seats.filter(c => !c.ws).length,
        sockets: wss.clients.size, limits: { rooms: maxRooms, seats: maxSeats, bots:maxBots },
        acceptingNewRooms: !closing && !admissionPaused && groups.length < maxRooms && seats.length < maxSeats,
        admissionPaused,
        counters: { ...counters } };
    },
  };
}
