import { completedRound } from "../src/roundDebrief.js";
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
  const timeout = Date.now() + 120000;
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
    const debrief=completedRound(previous,host.state.id);
    assert.equal(debrief.round.escaped,3);
    assert.equal(debrief.round.records,3);
    assert.equal(debrief.round.transmitted,true);
    for(const c of clients){
      assert.deepEqual(completedRound(c.state.s,c.state.id),debrief);
      const text=JSON.stringify(debrief);
      assert.ok(!text.includes(c.state.token));
      assert.deepEqual(Object.keys(debrief).sort(),["build","players","round","schema"]);
      assert.deepEqual(Object.keys(debrief.round).sort(),["captures","elapsedSeconds","escaped","investigators","records","rescues","result","transmitted"]);
    }
    // A finished match must not leak objectives, captures or roles into a
    // rematch. The same connected seats receive a new authoritative state.
    const priorRoles=new Map(previous.players.map(p=>[p.id,p.role]));
    host.send(JSON.stringify({start:true,prepare:true}));
    let readyRound;
    await wait(()=>{
      if(!clients.every(c=>c.state.loading?.round && !c.state.s?.end))return false;
      readyRound=clients[0].state.loading.round;
      return clients.every(c=>c.state.loading.round===readyRound);
    });
    for(const c of clients)c.send(JSON.stringify({ready:readyRound}));
    await wait(()=>clients.every(c=>!c.state.loading && !c.state.s?.end && c.state.s?.time>899));
    for(const c of clients){
      const {s,id,ack}=c.state;
      assert.equal(ack,0);
      assert.equal(s.found.length,0);
      assert.equal(s.taken.length,0);
      assert.equal(s.sent,false);
      assert.equal(s.dark,0);
      assert.ok(s.players.every(p=>priorRoles.has(p.id)&&priorRoles.get(p.id)!==p.role));
      assert.ok(s.players.every(p=>!p.caught&&!p.out&&p.energy===100&&p.battery>99.9));
      assert.equal(completedRound(s,id),null);
    }
    result.debriefConsistent=true;
    result.rematchClean=true;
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
