import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import WebSocket from "ws";
import { decodePacket } from "../server/protocol.js";
import { bucket, upgradeGate, allowedOrigin } from "../server/limits.js";
import { serverOptions } from "../server/config.js";
import { attachRooms } from "../server/rooms.js";

const input = (fields = {}) => JSON.stringify({ x: 0, z: 0, yaw: 0, ...fields });

test("packet validation rejects malformed values, injected state and binary data", () => {
  for (const raw of [
    "{", "null", "[]", "true", "42", '"start"', "{}", input({x:2}),
    input({yaw:1e100}), '{"x":0,"z":0,"yaw":1e999}',
    input({pitch:"0"}), input({lean:2}), input({run:"false"}),
    input({low:[]}), input({light:{}}), input({seq:-1}),
    input({seq:1.5}), input({seq:Number.MAX_SAFE_INTEGER+1}),
    input({position:[0,0]}), input({found:[0,1,2]}),
    input({role:"Silencer"}), '{"x":0,"z":0,"yaw":0,"__proto__":{}}',
    '{"start":"yes"}','{"start":true,"ready":"a"}',
    '{"prepare":true}','{"ready":null}','{"ready":""}',
    JSON.stringify({ready:"x".repeat(65)}),
  ]) assert.equal(decodePacket(raw), null, raw);
  assert.equal(decodePacket(input(), true), null);
  assert.deepEqual(decodePacket(input({seq:3,pitch:-7,lean:-1,run:1,low:0,light:true})), {
    kind:"input",seq:3,x:0,z:0,yaw:0,pitch:-1.54,lean:-1,
    run:true,low:false,light:true,use:false,vault:false
  });
  assert.deepEqual(decodePacket(input({start:true,prepare:true,seq:4,use:true})), {
    kind:"start",prepare:true
  });
  assert.deepEqual(decodePacket(input({ready:"round",seq:5})), {kind:"ready",round:"round"});
});

test("token buckets refill monotonically, and address table is capped and expires", () => {
  const b=bucket(2,2,0);
  assert.equal(b.take(0),true); assert.equal(b.take(0),true);
  assert.equal(b.take(0),false); assert.equal(b.take(499),false);
  assert.equal(b.take(500),true); assert.equal(b.take(400),false);
  const g=upgradeGate({rate:2,burst:2,globalRate:1000,globalBurst:100,maxKeys:2,idleMs:100});
  const now=performance.now();
  assert.equal(g.allow("a",now),true); assert.equal(g.allow("a",now),true);
  assert.equal(g.allow("a",now),false); assert.equal(g.allow("b",now),true);
  assert.equal(g.allow("c",now),false); assert.equal(g.tracked,2);
  g.sweep(now+101); assert.equal(g.tracked,0);
  assert.equal(g.allow("c",now+101),true);
  const global=upgradeGate({globalBurst:1,globalRate:1});
  assert.equal(global.allow("a",now),true);
  assert.equal(global.allow("b",now),false);
});

test("origin verification and operator settings validate exact values", () => {
  assert.equal(allowedOrigin(undefined,"localhost"),true);
  assert.equal(allowedOrigin("http://localhost:3000","localhost:3000"),true);
  assert.equal(allowedOrigin("https://hotel.test","hotel.test"),true);
  assert.equal(allowedOrigin("https://other.test","hotel.test"),false);
  assert.equal(allowedOrigin("null","hotel.test"),false);
  assert.equal(allowedOrigin("https://hotel.test/path","hotel.test"),false);
  assert.equal(allowedOrigin("https://hotel.test","internal:3000",new Set(["https://hotel.test"])),true);
  const opts=serverOptions({NOIR_MAX_ROOMS:"2",NOIR_MAX_SEATS:"10",NOIR_LOBBY_IDLE_MS:"5000",
    NOIR_ALLOWED_ORIGINS:"https://hotel.test",NOIR_HEALTH_DETAIL:"1"});
  assert.equal(opts.maxRooms,2); assert.equal(opts.maxSeats,10);
  assert.equal(opts.lobbyIdleMs,5000); assert.ok(opts.origins.has("https://hotel.test"));
  assert.equal(opts.detailedHealth,true);
  for(const env of [{NOIR_MAX_ROOMS:"0"},{NOIR_MAX_SEATS:"9999"},{NOIR_LOBBY_IDLE_MS:"-1"},
    {NOIR_HEALTH_DETAIL:"true"},{NOIR_ALLOWED_ORIGINS:"https://hotel.test/path"}])
    assert.throws(()=>serverOptions(env));
  assert.equal(serverOptions({}).detailedHealth,false);
});

async function harness(t, options={}) {
  const server=createServer(), manager=attachRooms(server,options), sockets=[];
  server.listen(0,"127.0.0.1"); await once(server,"listening");
  const address="127.0.0.1:"+server.address().port;
  t.after(()=>{for(const ws of sockets)ws.terminate();server.close()});
  function connect(path, protocol, options) {
    const ws=new WebSocket("ws://"+address+path,protocol,options);
    sockets.push(ws);
    ws.on("error",()=>{});
    ws.on("message",raw=>{ws.state=JSON.parse(raw)});
    return ws;
  }
  async function wait(fn) {
    const end=Date.now()+3000;
    while(!fn()) {assert.ok(Date.now()<end,"timed out");await sleep(15)}
  }
  async function open(path,protocol,options) {
    const ws=connect(path,protocol,options);
    await once(ws,"open"); await wait(()=>ws.state);
    return ws;
  }
  async function closeCode(path,protocol,options) {
    const ws=connect(path,protocol,options);
    const [code]=await once(ws,"close");
    return code;
  }
  async function status(path,options) {
    const ws=connect(path,undefined,options);
    const [req,res]=await once(ws,"unexpected-response");
    res.resume();req.destroy();ws.terminate();return res.statusCode;
  }
  return {manager,address,connect,wait,open,closeCode,status};
}

test("room and seat caps include disconnected reservations while valid resume succeeds", {timeout:8000},async t=>{
  const h=await harness(t,{maxRooms:1,maxSeats:2,grace:1500});
  const host=await h.open("/room/CAP001?create=1");
  assert.equal(await h.closeCode("/room/CAP002?create=1"),4007);
  const guest=await h.open("/room/CAP001");
  assert.equal(await h.closeCode("/room/CAP001"),4007);
  host.send('{"start":true}');
  await h.wait(()=>guest.state.s);
  const {id,token}=guest.state; guest.terminate();
  await h.wait(()=>host.state.paused);
  assert.equal(h.manager.stats().reservedSeats,1);
  assert.equal(h.manager.stats().seats,2);
  const resumed=await h.open("/room/CAP001","resume."+token);
  await h.wait(()=>!resumed.state.paused);
  assert.equal(resumed.state.id,id);
  const metrics=h.manager.stats();
  assert.equal(metrics.activeRounds,1);
  assert.equal(metrics.counters.rejectedJoins,2);
  assert.equal(metrics.acceptingNewRooms,false);
  assert.ok(!JSON.stringify(metrics).includes(token));
  assert.ok(!JSON.stringify(metrics).includes("CAP001"));
});

test("origin and upgrade limits reject before a room is admitted", {timeout:8000},async t=>{
  const h=await harness(t,{upgradeOptions:{rate:1,burst:3,globalBurst:20}});
  assert.equal(await h.status("/room/ORIG01?create=1",{origin:"https://other.invalid"}),403);
  assert.equal(h.manager.stats().rooms,0);
  const peer=await h.open("/room/ORIG01?create=1",undefined,{origin:"http://"+h.address});
  assert.equal(peer.state.count,1);
  assert.equal(await h.closeCode("/room/ORIG01?bad=1"),4000);
  assert.equal(await h.status("/room/ORIG02?create=1"),429);
  assert.equal(await h.status("/not-a-room"),404);
  assert.equal(h.manager.stats().rooms,1);
  assert.equal(h.manager.stats().counters.rejectedUpgrades,2);
});

test("idle lobby expires and its code can be reused; active round survives idle deadline", {timeout:8000},async t=>{
  const h=await harness(t,{lobbyIdleMs:400});
  const first=await h.open("/room/IDLE01?create=1");
  const [code]=await once(first,"close");
  assert.equal(code,4006); assert.equal(h.manager.stats().rooms,0);
  const host=await h.open("/room/IDLE01?create=1");
  const guest=await h.open("/room/IDLE01");
  host.send('{"start":true}');
  await h.wait(()=>guest.state.s);
  await sleep(650);
  assert.ok(!guest.state.s.end); assert.equal(h.manager.stats().activeRounds,1);
  const closed=once(host,"close");
  guest.close(4004,"Leave"); await h.wait(()=>host.state.s.end);
  assert.equal((await closed)[0],4006);
  assert.equal(h.manager.stats().counters.expiredRooms,2);
});

test("host-only start, stale sequence rejection and malformed packet kick isolate other room", {timeout:8000},async t=>{
  const h=await harness(t,{invalidLimit:4});
  const host=await h.open("/room/SAFE01?create=1");
  const guest=await h.open("/room/SAFE01");
  const other=await h.open("/room/SAFE02?create=1");
  const otherGuest=await h.open("/room/SAFE02");
  guest.send('{"start":true}');await sleep(100);assert.ok(!host.state.s);
  host.send('{"start":true}');other.send('{"start":true}');
  await h.wait(()=>guest.state.s&&otherGuest.state.s);
  guest.send(input({seq:7,yaw:0,light:true}));
  await h.wait(()=>guest.state.ack===7);
  guest.send(input({seq:6,yaw:2,light:false,use:true}));
  guest.send(input({seq:7,yaw:2,light:false,use:true}));
  await sleep(120);
  const p=guest.state.s.players.find(p=>p.id===guest.state.id);
  assert.equal(p.yaw,0);assert.equal(guest.state.ack,7);assert.equal(p.light,true);
  const closed=once(guest,"close"),time=other.state.s.time;
  guest.send('{"x":0,"z":0,"yaw":0,"found":[0,1,2]}');
  guest.send('{"x":0,"z":0,"yaw":0,"low":"true"}');
  guest.send(Buffer.from(input()));
  guest.send("not json");
  assert.equal((await closed)[0],4009);
  await h.wait(()=>host.state.s.end);
  assert.equal(host.state.count,1);assert.equal(host.state.paused,false);
  assert.equal(host.state.s.found.length,0);
  assert.ok(!other.state.s.end);
  await h.wait(()=>other.state.s.time<time);
  const counters=h.manager.stats().counters;
  assert.equal(counters.staleInputs,2);assert.equal(counters.invalidMessages,4);
  assert.equal(counters.invalidKicks,1);
});

test("sustained packet burst releases the offending seat without a reconnect reservation", {timeout:8000},async t=>{
  const h=await harness(t,{inputRate:2,inputBurst:5});
  const host=await h.open("/room/RATE01?create=1");
  const guest=await h.open("/room/RATE01");
  host.send('{"start":true}');await h.wait(()=>guest.state.s);
  const closed=once(guest,"close");
  for(let i=1;i<=12;i++) guest.send(input({seq:i}));
  assert.equal((await closed)[0],4008);
  await h.wait(()=>host.state.s.end);
  assert.equal(host.state.count,1);
  assert.equal(h.manager.stats().reservedSeats,0);
  assert.equal(h.manager.stats().counters.rateKicks,1);
  const replacement=await h.open("/room/RATE01");
  assert.equal(replacement.state.count,2);
});

test("client ping frames share the seat packet budget", {timeout:8000},async t=>{
  const h=await harness(t,{inputRate:2,inputBurst:5});
  const peer=await h.open("/room/PING01?create=1");
  const reply=once(peer,"pong");
  peer.ping("ok");
  assert.equal((await reply)[0].toString(),"ok");
  const closed=once(peer,"close");
  for(let i=0;i<12;i++) peer.ping();
  assert.equal((await closed)[0],4008);
  assert.equal(h.manager.stats().counters.rateKicks,1);
});

test("valid traffic cannot erase rolling invalid input strikes",async t=>{
 const h=await harness(t,{invalidLimit:3});
 const w=await h.open("/room/GUARD1?create=1"),closed=once(w,"close");
 for(let i=0;i<3;i++){w.send(input());w.send(input({position:[1,2]}));}
 assert.equal((await closed)[0],4009);
 assert.equal(h.manager.stats().counters.integrityKicks,1);
});
test("sustained replay is removed without awarding a win",async t=>{
 const h=await harness(t,{invalidLimit:3});
 const a=await h.open("/room/GUARD2?create=1"),b=await h.open("/room/GUARD2");
 a.send('{"start":true}');await h.wait(()=>b.state.s);
 const closed=once(b,"close");for(let i=0;i<10;i++)b.send(input({seq:1}));
 assert.equal((await closed)[0],4009);await h.wait(()=>a.state.s.end);
 assert.match(a.state.s.end,/Player left/);
 assert.equal(h.manager.stats().counters.replayKicks,1);
});
