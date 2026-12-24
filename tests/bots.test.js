import test from "node:test";
import assert from "node:assert/strict";
import {createBotMatch,createBotController} from "../shared/bots.js";
import {botRoute} from "../shared/botNav.js";
import {blocked,dist} from "../shared/world.js";
import {captureState} from "../shared/partner.js";
import {start,resolve} from "../shared/match.js";
const idle=p=>({x:0,z:0,yaw:p.yaw,pitch:0,light:false});
function run(match,seconds,check=()=>{}){
  for(let i=0;i<seconds*25&&!match.state.end;i++){
    match.tick(idle(match.human));
    check(match.state);
  }
}
test("bot configuration has one human, unique roles, bounded seats and a real match clock",()=>{
  for(const side of ["investigator","silencer"])for(const bots of [1,2,3,4,5]){
    const m=createBotMatch({side,bots});
    assert.equal(m.state.players.length,bots+1);
    assert.equal(m.state.players.filter(p=>p.bot).length,bots);
    assert.equal(new Set(m.state.players.map(p=>p.role)).size,bots+1);
    assert.equal(m.human.hunter,side==="silencer");
    assert.equal(m.state.players.filter(p=>p.hunter).length,1);
    const z=m.human.z;
    m.tick({...idle(m.human),z:-1});
    assert.notEqual(m.human.z,z);
    assert.equal(m.state.time,899.96);
  }
});
test("investigator bots complete records, lifts, radio and majority escape with 1–5 bots",()=>{
  for(const bots of [1,2,3,4,5]){
    const m=createBotMatch({side:"silencer",bots,difficulty:"normal"});
    let roof=false,door=false;
    run(m,120,s=>{
      roof||=s.players.some(p=>p.bot&&p.x>25);
      door||=s.open.some(Boolean);
      for(const p of s.players){
        assert.ok(Number.isFinite(p.x+p.z+p.energy+p.battery));
        assert.ok(p.energy>=0&&p.energy<=100&&p.battery>=0&&p.battery<=100);
        if(!p.out&&!p.caught&&!p.vault&&!p.cover&&!p.gesture?.station)
          assert.ok(!blocked(s,p.x,p.z,.30),p.role+" collided");
      }
    });
    assert.ok(roof&&door);
    assert.equal(m.state.found.length,3);
    assert.equal(new Set(m.state.found).size,3);
    assert.equal(m.state.sent,true);
    assert.equal(m.state.end,"Investigators escaped");
    assert.ok(m.state.players.filter(p=>p.out).length>bots/2);
  }
});
test("bot Silencer captures a stationary lone investigator with the normal contact action",()=>{
  for(const difficulty of ["easy","normal","hard"]){
    const m=createBotMatch({side:"investigator",bots:1,difficulty});
    run(m,45);
    assert.equal(m.state.end,"The Silencer wins",difficulty);
    assert.ok(m.human.caught);
    assert.equal(m.human.captures,1);
    assert.equal(m.state.players[0].gesture?.kind,"assist");
  }
});
test("a teammate bot rescues the human with a real assist and injury state",()=>{
  const m=createBotMatch({side:"investigator",bots:2,difficulty:"easy"});
  const [h,p,q]=m.state.players;
  Object.assign(h,{x:40,z:2,light:false});
  Object.assign(p,{x:0,z:5.68});Object.assign(q,{x:0,z:4.46,yaw:Math.PI});
  captureState(p,true);
  run(m,12,()=>{});
  assert.equal(p.rescues,1);
  assert.ok(!p.caught&&p.injured>0);
});
test("navigation stays on a level, opens ordinary doors and avoids the desk",()=>{
  const m=createBotMatch({side:"silencer",bots:1});
  const p=m.state.players[1],s=m.state;
  const route=botRoute(s,p,{x:0,z:-8});
  assert.ok(route.length>1);
  assert.ok(route.some(q=>Math.abs(q.x)>2));
  assert.deepEqual(botRoute(s,p,{x:40,z:0}),[]);
  assert.ok(dist(route.at(-1),{x:0,z:-8})<.6);
});
test("difficulty changes behavior rather than movement or objective rules",()=>{
  const times=[];
  for(const difficulty of ["easy","normal","hard"]){
    const m=createBotMatch({side:"silencer",bots:1,difficulty});
    run(m,120);
    assert.equal(m.state.end,"Investigators escaped");
    times.push(900-m.state.time);
  }
  assert.ok(times[0]>times[1]&&times[1]>times[2],times.join(","));
});

test("shared controller completes a six-seat mixed roster with server-style actor IDs",()=>{
  // This exercises authoritative bot planning independently of socket scheduling.
  const s=start([101,102,-1,-2,-3,-4]);
  for(const p of s.players)if(p.id<0)p.bot=true;
  const step=createBotController(s,"normal");
  for(let i=0;i<3000&&!s.end;i++){
    for(const p of s.players)if(p.bot)step(p,.04);
    resolve(s,.04);
  }
  assert.equal(s.found.length,3);
  assert.equal(s.sent,true);
  assert.equal(s.end,"Investigators escaped");
  assert.ok(s.players.filter(p=>p.bot&&p.out).length>=3);
});
