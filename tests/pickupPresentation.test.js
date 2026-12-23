import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { pickupPresentation,pickupProjection } from "../src/engine/pickupPresentation.js";
import { gripFrame, projectGrip } from "../src/engine/grip.js";
import { durations } from "../shared/gestures.js";
import { action,start,resolve } from "../shared/match.js";
import { inspection } from "../src/engine/inspection.js";
import { loadCast,roles } from "./castFixture.js";
import { bindHands } from "../src/engine/viewRig.js";

const duration=durations.collect;
function setup(cell=false){
  const s=start([0,1]),p=s.players[1];
  Object.assign(p,cell
    ?{x:2.24,z:-.04,yaw:-Math.PI/2,battery:12}
    :{x:-11,z:3.47,yaw:0});
  const use=action(s,p);assert.equal(use[0],cell?"Take battery":"Collect record");
  use[1]();return {s,p};
}
const phase=v=>1-v.player.gesture.remaining/duration;
const pose=()=>({contact:new T.Vector3(.04,-.18,-1.16),fov:75,orientation:new T.Quaternion()});

test("late authoritative award begins at exact contact and finishes once after the server clears",()=>{
  for(const cell of [false,true]) for(const hz of [30,60,120]){
    const {s,p}=setup(cell),present=pickupPresentation(),dt=1/hz;
    resolve(s,.18);
    assert.ok(phase(present(s,p,null,dt))<.4);
    // Simulate a late packet which has already advanced beyond contact.
    resolve(s,.49);
    assert.ok(p.gesture.collected);
    const state=structuredClone(s), first=present(s,p,null,dt);
    assert.equal(first.firstAward,true);
    assert.ok(Math.abs(phase(first)-.4)<1e-9);
    assert.ok(gripFrame(first.player,pose(),16/9).show);
    assert.deepEqual(s,state);
    let shown=1,previous=.4,elapsed=0,finished=false;
    while(elapsed<1){
      resolve(s,dt);elapsed+=dt;
      const v=present(s,p,null,dt);
      if(!v.key){finished=true;break;}
      assert.ok(phase(v)>previous);
      assert.ok(phase(v)-previous<=dt/duration+1e-8);
      assert.equal(v.firstAward,false);
      if(gripFrame(v.player,pose(),16/9).show)shown++;
      previous=phase(v);
    }
    assert.ok(finished && shown>=Math.floor(.4*hz));
    assert.ok(elapsed>=.6*duration && elapsed<.6*duration+dt*2);
    for(let i=0;i<15;i++)assert.equal(present(s,p,null,dt).key,undefined);
    assert.equal(cell?s.taken.length:s.found.length,1);
    if(cell)assert.equal(p.battery,72);
  }
});

test("stalled and rewound approach packets never reach the award pose or synthesize an item",()=>{
  const {s,p}=setup(),present=pickupPresentation();
  resolve(s,.16);
  const a=present(s,p,null,.016);
  p.gesture.remaining=duration*.9;
  const b=present(s,p,null,.016);
  assert.ok(phase(b)>=phase(a));
  for(let i=0;i<60;i++){
    const v=present(s,p,null,.016);
    assert.ok(phase(v)<=.39);
    assert.equal(v.player.gesture.collected,false);
    assert.equal(gripFrame(v.player,pose(),16/9).show,false);
  }
  // A competing owner wins and this player's action is revoked.
  s.found.push(p.gesture.record);
  delete p.gesture;
  assert.equal(present(s,p,null,.016).key,undefined);
});

test("a held inspection reaches the carry pose smoothly, survives gesture expiry and stows once",()=>{
  for(const cell of [false,true]){
    const {s,p}=setup(cell),present=pickupPresentation(),inspect=inspection();
    const dt=1/60;
    resolve(s,.34);
    let v=present(s,p,null,dt);
    assert.equal(v.firstAward,true);
    for(let i=0;i<60;i++){
      resolve(s,dt);
      v=present(s,p,inspect.step(s,p,true,dt),dt);
    }
    assert.equal(p.gesture,undefined);
    assert.ok(Math.abs(phase(v)-.71)<1e-8);
    assert.ok(v.inspection.mix>.99);
    for(let i=0;i<30;i++){
      v=present(s,p,inspect.step(s,p,false,dt),dt);
    }
    assert.equal(v.key,undefined);
    assert.equal(cell?s.taken.length:s.found.length,1);
  }
});

test("camera-relative anchor stays fixed after award/turn and missing anchors never pop in",()=>{
  const {s,p}=setup(),present=pickupPresentation(),projection=pickupProjection();
  resolve(s,.16);
  let v=present(s,p,null,.016);
  const approach=pose();approach.pickupKey=v.key;
  projection.apply(v.player,approach);
  resolve(s,.22);
  v=present(s,p,null,.016);
  const away={pickupKey:v.key,fov:79,orientation:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),2)};
  projection.apply(v.player,away);
  const first=gripFrame(v.player,away,16/9);
  assert.ok(first.show);
  const projected=projectGrip(approach.contact,approach.fov);
  assert.ok(first.center.clone().normalize().distanceTo(projected.clone().normalize())<1e-6);
  const turned={...pose(),pickupKey:v.key,contact:new T.Vector3(.4,.4,-.3),fov:79};
  projection.apply(v.player,turned);
  const same=gripFrame(v.player,turned,16/9);
  assert.ok(first.center.distanceTo(same.center)<1e-8);
  assert.ok(first.turn.angleTo(same.turn)<1e-8);
  const missing=pickupProjection(),blank={pickupKey:v.key};
  missing.apply(v.player,blank);
  assert.equal(gripFrame(v.player,blank,16/9),undefined);
  const later={...pose(),pickupKey:v.key};
  missing.apply(v.player,later);
  assert.equal(gripFrame(v.player,later,16/9),undefined);
});

test("hard interruptions, changed role and award rollback retire the current pickup",()=>{
  for(const flag of [{caught:true},{hidden:0},{camera:true},{vault:{}},{cover:{}},
    {motion:"Sprint"},{out:true},{appearance:"Hacker"},{x:10},{rollback:true},{end:true}]){
    const {s,p}=setup(),present=pickupPresentation();
    resolve(s,.34);
    const first=present(s,p,null,.016);
    assert.ok(first.key);
    const prior={...p};
    if(flag.rollback)s.found=[];else if(flag.end)s.end=true;else Object.assign(p,flag);
    const v=present(s,p,null,.016);
    assert.equal(v.key,undefined);assert.equal(v.player.gesture,undefined);
    assert.equal(v.cut,true);
    // Retreating from an interruption with the same action cannot re-award.
    if(!flag.appearance && !flag.x && !flag.rollback && !flag.end){
      Object.assign(p,prior);
      for(const field of Object.keys(flag)) if(!(field in prior))delete p[field];
      assert.equal(present(s,p,null,.016).key,undefined);
    }
  }
});

test("visible item is locked to its calibrated pad until below view; six roles and both tiers",async()=>{
  let max=0,minClear=Infinity,count=0;
  for(const role of roles) for(const tier of ["hands","hands-lite"]){
    const {scene,bones}=await loadCast(role,tier),arms=[{g:new T.Group()},{g:new T.Group()}];
    const update=bindHands(scene,arms,role,tier==="hands-lite");
    for(const type of ["record","cell"]) for(const aspect of [16/9,393/820])
      for(const u of [.4,.48,.61,.71,.8,.9,.919,.92,.95,.99]){
        const p={gesture:{kind:"collect",collected:true,[type]:1,remaining:duration*(1-u)}};
        const frame=gripFrame(p,pose(),aspect,update.pad);
        if(frame.show){
          assert.equal(frame.contact,1);
          arms[0].g.position.copy(frame.wrist);arms[0].g.quaternion.copy(frame.rotation);
          // Projected authored thumb calibration, independent of surface solve.
          update(1,frame.curl,0,0,frame.item,frame);
          scene.updateMatrixWorld(true);
          const pad=new T.Vector3(-.015,-.013,.002).applyMatrix4(bones.Thumb3R.matrixWorld);
          const gap=pad.distanceTo(frame.grip);max=Math.max(max,gap);
          assert.ok(gap<.001);count++;
        }else if(u===.92){
          // Bounding sphere conservatively encloses each prop at the end of stow.
          const radius=frame.size*(type==="record"?.40:.18);
          const margin=-(frame.center.y+radius)-Math.tan(29*Math.PI/180)*(-frame.center.z+radius);
          minClear=Math.min(minClear,margin);
          assert.ok(margin>.015,type+" "+margin);
        }
      }
  }
  console.log({sampledPadContacts:count,maxProjectedPadErrorMetres:max,minimumStowFrustumClearanceMetres:minClear});
});
