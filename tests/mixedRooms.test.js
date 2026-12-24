import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import WebSocket from "ws";
import { attachRooms } from "../server/rooms.js";
import { decodePacket } from "../server/protocol.js";
import { serverOptions } from "../server/config.js";
import { completedRound } from "../src/roundDebrief.js";

async function harness(t,options={}){
  const server=createServer(),rooms=attachRooms(server,options),peers=[];
  server.listen(0,"127.0.0.1");await once(server,"listening");
  t.after(()=>{peers.forEach(w=>w.terminate());server.close();});
  function connect(code,create=false,token){
    const w=new WebSocket("ws://127.0.0.1:"+server.address().port+"/room/"+code+(create?"?create=1":""),token?"resume."+token:undefined);
    peers.push(w);w.on("message",m=>w.data=JSON.parse(m));return w;
  }
  async function wait(w,predicate){
    while(!predicate(w.data))await once(w,"message",{signal:t.signal});
    return w.data;
  }
  const send=(w,data)=>w.send(JSON.stringify(data));
  const configure=(w,fillBots=true,difficulty="normal")=>send(w,{fillBots,difficulty});
  return {rooms,connect,wait,send,configure};
}
test("bot configuration is an exact typed control packet; operators can disable bot capacity",()=>{
  assert.deepEqual(decodePacket('{"fillBots":true,"difficulty":"hard"}'),{kind:"bots",fillBots:true,difficulty:"hard"});
  for(const x of [{fillBots:1,difficulty:"easy"},{fillBots:true},{difficulty:"normal"},{fillBots:true,difficulty:"constructor"},{fillBots:true,difficulty:"hard",start:true},{fillBots:false,difficulty:"normal",id:-1}]){
    assert.equal(decodePacket(JSON.stringify(x)),null);
  }
  assert.equal(serverOptions({NOIR_MAX_BOTS:"0"}).maxBots,0);
  assert.throws(()=>serverOptions({NOIR_MAX_ROOMS:"1",NOIR_MAX_BOTS:"6"}));
});
test("one through six humans can start six-seat mixed rounds; human-only mode and host ownership are preserved",{timeout:12000},async t=>{
  const {rooms,connect,wait,send,configure}=await harness(t);
  const host=connect("MIX001",true);
  await wait(host,d=>d?.count===1);
  send(host,{start:true});await sleep(100);assert.equal(host.data.s,undefined);
  configure(host,true,"hard");
  await wait(host,d=>d?.fillBots&&d.difficulty==="hard");
  for(let humans=1;humans<=6;humans++){
    if(humans>1){
      const guest=connect("MIX001");await wait(guest,d=>d?.count===humans);
      configure(guest,false,"easy");await sleep(80);
      assert.equal(host.data.fillBots,true);assert.equal(host.data.difficulty,"hard");
    }
    send(host,{start:true});
    const d=await wait(host,d=>d?.s&&!d.s.end);
    assert.equal(d.count,humans);
    assert.equal(d.s.players.length,6);
    assert.equal(d.s.players.filter(p=>p.bot).length,6-humans);
    assert.equal(new Set(d.s.players.map(p=>p.id)).size,6);
    assert.equal(d.s.players.filter(p=>p.hunter).length,1);
    assert.ok(d.s.players.filter(p=>p.bot).every(p=>p.id<0));
    assert.equal(rooms.stats().bots,6-humans);
    assert.equal(rooms.stats().seats,humans);
    assert.equal(rooms.adminRooms()[0].seats.filter(p=>p.bot).length,6-humans);
    configure(host,false,"easy");await sleep(80);assert.equal(host.data.fillBots,true);
    assert.equal(rooms.adminAction({action:"end",code:"MIX001"}),true);
    const result=await wait(host,d=>d?.s?.end);
    const debrief=completedRound(result.s,result.id);
    assert.equal(debrief.mode,humans<6?"mixed":undefined);
    assert.equal(debrief.bots,humans<6?6-humans:undefined);
    assert.equal(rooms.stats().bots,0);
  }
  configure(host,false,"normal");await wait(host,d=>!d.fillBots);
});
test("mixed preparation waits only for humans; bots move authoritatively and pause for reconnect and operator",{timeout:16000},async t=>{
  const {rooms,connect,wait,send,configure}=await harness(t,{grace:1200});
  const host=connect("MIX002",true);await wait(host,d=>d?.count===1);
  const guest=connect("MIX002");await wait(guest,d=>d?.count===2);
  configure(host,true,"easy");await wait(host,d=>d.fillBots);
  send(host,{start:true,prepare:true});
  const initial=await wait(host,d=>d.loading);
  const token=guest.data.token,guestId=guest.data.id;
  send(host,{ready:initial.loading.round});
  const waiting=await wait(guest,d=>d.loading?.ready===1);
  assert.equal(waiting.s.time,900);assert.equal(waiting.loading.seconds,0);
  send(guest,{ready:initial.loading.round});
  await wait(host,d=>!d.loading&&d.s.time<900);
  const moved=await wait(host,d=>d.s.players.some(p=>p.bot&&initial.s.players.some(q=>q.id===p.id&&Math.hypot(p.x-q.x,p.z-q.z)>.3)));
  assert.equal(moved.s.players.filter(p=>p.bot).length,4);
  assert.equal(moved.s.botDifficulty,"easy");
  send(host,{seq:8,x:0,z:0,yaw:0});
  await wait(host,d=>d.ack===8);
  guest.terminate();
  const paused=await wait(host,d=>d.paused);
  const invalid=connect("MIX002",false,"bogus");assert.equal((await once(invalid,"close"))[0],4005);
  await sleep(120);assert.equal(host.data.s.time,paused.s.time);
  assert.deepEqual(host.data.s.players,paused.s.players);
  const resumed=connect("MIX002",false,token);
  const live=await wait(resumed,d=>d?.s&&!d.paused);
  assert.equal(live.id,guestId);assert.equal(live.s.players.filter(p=>p.bot).length,4);
  const late=connect("MIX002");assert.equal((await once(late,"close"))[0],4001);
  assert.equal(rooms.adminAction({action:"pause",code:"MIX002",paused:true}),true);
  const hold=await wait(host,d=>d.operatorPaused);
  await sleep(120);assert.equal(host.data.s.time,hold.s.time);
  assert.deepEqual(host.data.s.players,hold.s.players);
  assert.equal(rooms.adminAction({action:"pause",code:"MIX002",paused:false}),true);
  await wait(host,d=>!d.paused&&d.s.time<hold.s.time);
  resumed.terminate();
  const end=await wait(host,d=>d.s.end);
  assert.match(end.s.end,/Player left/);assert.equal(end.count,1);
  assert.equal(rooms.stats().bots,0);
  send(host,{start:true});const next=await wait(host,d=>!d.s.end);
  assert.equal(next.s.players.filter(p=>p.bot).length,5);
});
test("bot capacity is global, released after end, and never consumes human transport seats",{timeout:5000},async t=>{
  const {rooms,connect,wait,send,configure}=await harness(t,{maxBots:5,maxSeats:2});
  const one=connect("MIX003",true);await wait(one,d=>d?.count===1);
  configure(one);await wait(one,d=>d.fillBots);send(one,{start:true});await wait(one,d=>d.s);
  const two=connect("MIX004",true);await wait(two,d=>d?.count===1);
  configure(two);await wait(two,d=>d.fillBots);send(two,{start:true});
  const denied=await wait(two,d=>d.startError);
  assert.match(denied.startError,/AI capacity/);assert.equal(denied.s,undefined);
  assert.equal(rooms.stats().seats,2);assert.equal(rooms.stats().bots,5);
  assert.equal(rooms.adminAction({action:"close",code:"MIX003"}),true);
  send(two,{start:true});await wait(two,d=>d.s);
  assert.equal(rooms.stats().bots,5);
});
test("stable mixed rosters rotate every human through each role on rematch",{timeout:5000},async t=>{
  const {rooms,connect,wait,send,configure}=await harness(t);
  const host=connect("MIX005",true);await wait(host,d=>d?.count===1);
  configure(host);await wait(host,d=>d.fillBots);
  const roles=new Set();
  for(let i=0;i<6;i++){
    send(host,{start:true});
    const d=await wait(host,d=>d.s&&!d.s.end);
    roles.add(d.s.players.find(p=>p.id===d.id).role);
    assert.equal(rooms.adminAction({action:"end",code:"MIX005"}),true);
    await wait(host,d=>d.s.end);
  }
  assert.equal(roles.size,6);
});
