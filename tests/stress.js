// Independent server process, real sockets. All clients are local and scripted.
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import WebSocket from "ws";
function integer(key, fallback, min, max) {
  const raw = process.env[key];
  const n = raw === undefined ? fallback : Number(raw);
  assert.ok((raw === undefined || /^\d+$/.test(raw)) && Number.isInteger(n) &&
    n >= min && n <= max, key + " must be an integer from " + min + " to " + max);
  return n;
}
const port = integer("STRESS_PORT", 3498, 1024, 65535);
const roomCount = integer("STRESS_ROOMS", 8, 2, 16);
const duration = integer("STRESS_SECONDS", process.env.SOAK === "1" ? 61 : 18, 15, 600);
const minHz=integer("STRESS_MIN_HZ",0,0,25);
const exec = promisify(execFile);
// Always use a disposable loopback instance, never a public game or real credentials.
const env = {...process.env};
for (const key of Object.keys(env)) if (key.startsWith("NOIR_")) delete env[key];
Object.assign(env,{PORT:String(port),NOIR_BIND_HOST:"127.0.0.1",NOIR_HEALTH_DETAIL:"1",
  NOIR_MAX_ROOMS:String(roomCount),NOIR_MAX_SEATS:String(roomCount*6)});

const server = spawn(process.execPath, ["server/index.js"], {
  env,
  stdio: ["ignore", "pipe", "inherit"],
});
const actions = [],
  interrupted = [],
  gaps = [],
  clients = [];
let isolation = true,
  valid = true,
  packets = 0,
  bytes = 0, inputBytes=0;
const resources=[];
let sampling=false;
async function resourceSample(){
  if(sampling)return;
  sampling=true;
  try{
    // ps CPU is lifetime average for this child; RSS is resident KiB.
    const {stdout}=await exec("ps",["-p",String(server.pid),"-o","pcpu=,rss="],{timeout:1000});
    const [cpu,rss]=stdout.trim().split(/\s+/).map(Number);
    if(Number.isFinite(cpu)&&Number.isFinite(rss)&&rss>0)resources.push({cpu,rss});
  }catch{}finally{sampling=false;}
}
let startError;server.on("error",error=>{startError=error;});
server.on("exit",(code,signal)=>{startError=Error("Stress child exited: "+(signal||code));});
async function wait(check, stage) {
  const end = Date.now() + 15000;
  while (!check()) {
    if(startError)throw startError;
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
  ws.on("error",error=>{startError=error;});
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
  assert.ok(a.length,"no timing samples");
  a.sort((a, b) => a - b);
  return {
    samples: a.length,
    p50: +a[Math.floor(a.length * 0.5)].toFixed(1),
    p95: +a[Math.floor(a.length * 0.95)].toFixed(1),
    p99: +a[Math.floor(a.length * 0.99)].toFixed(1),
    max: +a.at(-1).toFixed(1),
  };
}
let loop, resourceLoop;
try {
  let listening=false;
  server.stdout.on("data",buf=>{if(buf.toString().includes("NOIR listening"))listening=true;});
  await wait(()=>listening,"server startup");
  const healthURL="http://127.0.0.1:"+port+"/health/rooms";
  const rooms = await Promise.all(
    Array.from({ length: roomCount }, (_, j) => group(5 + (j % 2))),
  );
  for (const r of rooms)
    r.members[0].ws.send(JSON.stringify({ start: true, prepare: true }));
  await wait(() => clients.every((c) => c.data.s?.time < 900), "countdown");
  const begin = performance.now(), initialClock=rooms[1].members[0].data.s.time;
  const initialHealth=await fetch(healthURL,{signal:AbortSignal.timeout(5000)}).then(r=>{assert.ok(r.ok);return r.json();});
  assert.equal(initialHealth.rooms,roomCount);
  assert.equal(initialHealth.seats,clients.length);
  assert.equal(initialHealth.activeRounds,roomCount);
  await resourceSample();
  resourceLoop=setInterval(resourceSample,2000);
  loop = setInterval(() => {
    for (const c of clients) {
      if (c.ws.readyState !== 1 || c.data.paused) continue;
      const seq = ++c.seq,
        t = seq + c.index * 11;
      c.sent.set(seq, performance.now());
      c.sent.delete(seq - 60);
      const packet=JSON.stringify({
          seq,
          x: t % 64 < 32 ? 1 : -1,
          z: -1,
          yaw: Math.sin(t * 0.042) * 2.7,
          pitch: 0.35 * Math.sin(t * 0.1),
          run: t % 100 < 50,
          light: t % 80 < 40,
          use: t % 53 === 0,
          vault: t % 73 === 0,
        });
      inputBytes+=Buffer.byteLength(packet);
      c.ws.send(packet);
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
  await sleep(Math.max(0,duration*1000-(performance.now()-begin)));
  clearInterval(loop);
  await wait(
    () => clients.every((c) => c.ack === c.seq),
    "final acknowledgements",
  );
  assert.ok(isolation, "cross-room player");
  assert.ok(valid, "player state");
  assert.ok(clients.every((c) => c.moved && !c.data.s.end));
  const elapsed = (performance.now() - begin) / 1000;
  clearInterval(resourceLoop);await resourceSample();
  const health=await fetch(healthURL,{signal:AbortSignal.timeout(5000)}).then(r=>{assert.ok(r.ok);return r.json();});
  assert.equal(health.rooms,roomCount);
  assert.equal(health.seats,clients.length);
  assert.equal(health.reservedSeats,0);
  assert.equal(health.activeRounds,roomCount);
  for(const key of ["rateKicks","invalidKicks","slowPeers","rejectedJoins","rejectedUpgrades"])
    assert.equal(health.counters[key],0,key);
  const hz=(initialClock-control.data.s.time)*25/elapsed;
  assert.ok(hz>=minHz,"unaffected room tick rate below configured floor");
  console.log(
    JSON.stringify(
      {
        rooms: rooms.length,
        clients: clients.length,
        requestedSeconds:duration,
        seconds: +elapsed.toFixed(2),
        inputs: clients.reduce((n, c) => n + c.seq, 0),
        packets,
        bytes,
        inputBytes,
        snapshotPayloadMbps:+(bytes*8/elapsed/1e6).toFixed(3),
        inputPayloadMbps:+(inputBytes*8/elapsed/1e6).toFixed(3),
        serverProcess: resources.length ? {
          samples:resources.length,
          lifetimeAverageCpuPercentLast:resources.at(-1).cpu,
          peakResidentMiB:+(Math.max(...resources.map(r=>r.rss))/1024).toFixed(1)
        } : null,
        roomCounters:health.counters,
        isolation,
        valid,
        rejoined: true,
        allMoved: true,
        lastInputsAcknowledged: true,
        unaffectedRoomHz: +hz.toFixed(2),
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
  clearInterval(resourceLoop);
  for (const c of clients) c.ws.terminate();
  server.kill();
}
