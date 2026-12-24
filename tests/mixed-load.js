// A disposable real-socket mixed-room load probe. No external server or
// credentials. Measures scheduling, not device rendering or public capacity.
import {createServer} from "node:http";
import {once} from "node:events";
import {setTimeout as sleep} from "node:timers/promises";
import assert from "node:assert/strict";
import WebSocket from "ws";
import {attachRooms} from "../server/rooms.js";

const roomCount=6,seconds=20;
const server=createServer(),rooms=attachRooms(server,{maxRooms:roomCount,maxSeats:roomCount,maxBots:30});
const peers=[];
server.listen(0,"127.0.0.1");await once(server,"listening");
async function wait(fn){
  const end=Date.now()+10000;
  while(!fn()){
    assert.ok(Date.now()<end,"Timed out waiting for mixed room");
    await sleep(20);
  }
}
try{
  for(let i=0;i<roomCount;i++){
    const code="MIXLD"+i;
    const w=new WebSocket("ws://127.0.0.1:"+server.address().port+"/room/"+code+"?create=1");
    const client={w,seq:0,frames:0,first:null,last:null,valid:true};
    peers.push(client);
    w.on("message",raw=>{
      const d=client.data=JSON.parse(raw);
      if(!d.s)return;
      client.valid&&=d.count===1&&d.s.players.length===6&&d.s.players.filter(p=>p.bot).length===5&&
        d.s.players.some(p=>!p.bot&&p.id===d.id)&&d.s.players.every(p=>Number.isFinite(p.x+p.z));
      if(!d.s.end){
        client.first??=d.s.time;client.last=d.s.time;client.frames++;
      }
    });
    await wait(()=>client.data?.count===1);
    w.send('{"fillBots":true,"difficulty":"normal"}');
    await wait(()=>client.data.fillBots);
  }
  for(const c of peers)c.w.send('{"start":true}');
  await wait(()=>peers.every(c=>c.data.s));
  assert.equal(rooms.stats().bots,30);
  const start=performance.now();
  for(const c of peers){c.first=c.data.s.time;c.last=c.first;c.frames=0;}
  const timer=setInterval(()=>{
    for(const c of peers)c.w.send(JSON.stringify({seq:++c.seq,x:0,z:0,yaw:0,light:false}));
  },40);
  try{await sleep(seconds*1000);}finally{clearInterval(timer);}
  const elapsed=(performance.now()-start)/1000,stats=rooms.stats();
  assert.ok(peers.every(c=>c.valid&&c.frames>100&&c.first>c.last));
  assert.equal(stats.seats,6);
  assert.equal(stats.counters.invalidMessages,0);
  assert.equal(stats.counters.rateKicks,0);
  for(const [i,c] of peers.entries()){
    const simulation=(c.first-c.last)*25/elapsed;
    console.log("Room",i+1,"| snapshots",c.frames,"| effective simulation Hz",simulation.toFixed(2),"| "+(c.data.s.end||"active"));
  }
  console.log("PASS | 6 rooms, 6 human sockets, 30 starting AI actors |",elapsed.toFixed(2),"s | valid isolated rosters and motion");
}finally{
  for(const c of peers)c.w.terminate();
  await new Promise(resolve=>server.close(resolve));
}
