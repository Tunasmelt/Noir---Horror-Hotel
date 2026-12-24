// A real two-seat room exercises the other game-ending condition, with
// sequenced controls and no server-side state injection.
import {attachRooms} from "../server/rooms.js";
import {createServer} from "node:http";
import {once} from "node:events";
import {setTimeout as sleep} from "node:timers/promises";
import assert from "node:assert/strict";
import WebSocket from "ws";
import {action} from "../shared/match.js";
import {completedRound} from "../src/roundDebrief.js";
const server=createServer();
attachRooms(server);
server.listen(0,"127.0.0.1");
await once(server,"listening");
const peers=[];
async function wait(fn,label,ms=6000){
  const end=performance.now()+ms;
  while(!fn()){
    assert.ok(performance.now()<end,label);
    await sleep(8);
  }
}
async function connect(create){
  const c=new WebSocket("ws://127.0.0.1:"+server.address().port+"/room/VICTRY"+(create?"?create=1":""));
  peers.push(c);
  c.seq=0;
  c.on("message",m=>c.state=JSON.parse(m));
  await once(c,"open");return c;
}
const send=(c,k)=>c.send(JSON.stringify({x:0,z:0,yaw:0,light:true,...k,seq:++c.seq}));
try{
  const host=await connect(true),guest=await connect(false);
  await wait(()=>peers.every(c=>c.state?.count===2),"both seats");
  host.send('{"start":true}');
  await wait(()=>peers.every(c=>c.state.s?.players.length===2),"initial round");
  const s=()=>host.state.s;
  const hunter=peers.find(c=>s().players.find(p=>p.id===c.state.id).hunter);
  const target=peers.find(c=>c!==hunter);
  const player=c=>s().players.find(p=>p.id===c.state.id);
  for(const [x,z] of [[2.7,-8],[2.7,-4],[2.56,3],[2.57,7],[0,9],[-.7,8.95]]){
    const end=performance.now()+7000;
    while(Math.hypot(player(hunter).x-x,player(hunter).z-z)>.13){
      const p=player(hunter);
      assert.ok(performance.now()<end,"hunter route blocked "+x+","+z);
      send(hunter,{z:-1,yaw:Math.atan2(p.x-x,p.z-z),light:true});
      await sleep(40);
    }
  }
  const a=player(hunter),b=player(target),yaw=Math.atan2(a.x-b.x,a.z-b.z);
  assert.equal(action(s(),{...a,yaw})?.[0],"Capture");
  send(hunter,{yaw,use:true});
  await wait(()=>peers.every(c=>c.state.s.end==="The Silencer wins"),"capture victory");
  const expected=completedRound(host.state.s,host.state.id);
  assert.equal(expected.round.captures,1);
  assert.equal(expected.round.investigators,1);
  assert.equal(expected.round.escaped,0);
  for(const c of peers)assert.deepEqual(completedRound(c.state.s,c.state.id),expected);
  // A non-host cannot start the next round.
  guest.send('{"start":true}');
  await sleep(150);
  assert.equal(host.state.s.end,"The Silencer wins");
  host.send('{"start":true}');
  await wait(()=>peers.every(c=>!c.state.s.end && c.state.s.time>899),"host rematch");
  for(const c of peers){
    const p=c.state.s.players.find(q=>q.id===c.state.id);
    assert.equal(p.hunter,c===target);
    assert.equal(c.state.ack,0);
    assert.ok(!p.caught&&!p.out&&!p.captures);
    assert.equal(completedRound(c.state.s,c.state.id),null);
  }
  console.log("PASS | two-seat Silencer victory, identical debrief, host-only rematch, rotated roles");
}finally{
  for(const c of peers)c.terminate();
  server.close();
}
