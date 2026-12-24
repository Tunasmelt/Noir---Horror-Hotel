import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { start, action, resolve } from "../shared/match.js";
import { snapshots } from "../shared/snapshots.js";
import { gesture } from "../shared/gestures.js";
import { phonePose } from "../shared/stations.js";
import { animateCast, observedPose } from "../src/engine/actors.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";
import { clothEnvelope } from "../src/engine/secondary.js";
import { clearReachArc } from "../src/engine/interactionClearance.js";
import { loadCast, roles } from "./castFixture.js";

test("telephone hand follows the current receiver clock through the buffering window", () => {
  const s=start([0,1,2]), [,p,eye]=s.players, h=snapshots();
  Object.assign(p,{x:1.3,z:-5.2,yaw:0,pitch:-.2});
  let progress=0, count=0;
  for(let i=0;i<75;i++){
    if(i===3){assert.equal(action(s,p)[0],"Check telephone");action(s,p)[1]();}
    resolve(s,.04);
    const packet=structuredClone(s);
    h.push(packet,i*40);
    const q=h.read(i*40,packet,eye.id).players[1];
    if(!p.gesture)continue;
    assert.equal(q.gesture.remaining,p.gesture.remaining);
    assert.equal(phonePose(q).mix,phonePose(p).mix);
    assert.ok(gesture(q).progress>=progress);
    progress=gesture(q).progress;count++;
  }
  assert.ok(count>40);
});
test("generic gestures never rewind, but a new sequence and round reset the clock", () => {
  const s=start([0,1,2]), q=s.players[1], h=snapshots();
  let previous=Infinity;
  for(let i=0;i<8;i++){
    s.time-=.04;
    if(i>=2)q.gesture={kind:"search",seq:7,remaining:1-(i-2)*.04};
    const p=structuredClone(s);h.push(p,i*40);
    const shown=h.read(i*40,p,0).players[1];
    if(shown.gesture){assert.ok(shown.gesture.remaining<=previous);previous=shown.gesture.remaining;}
  }
  q.gesture={kind:"search",seq:8,remaining:1};
  s.time-=.04;let p=structuredClone(s);h.push(p,320);
  assert.equal(h.read(320,p,0).players[1].gesture.remaining,1);
  q.gesture={kind:"search",seq:7,remaining:2};s.time+=10;
  p=structuredClone(s);h.push(p,360);
  assert.equal(h.read(360,p,0).players[1].gesture.remaining,2);
});
test("a cover release or change of role does not blend stale positions back in",()=>{
  for(const [cover,change] of [[true,q=>{delete q.cover;}],[false,q=>{q.role="Medic";}]]){
    const h=snapshots(),s=start([0,1,2]),q=s.players[1];
    if(cover)q.cover={};q.x=0;h.push(structuredClone(s),0);
    s.time-=.04;q.x=.4;h.push(structuredClone(s),40);
    change(q);s.time-=.04;q.x=.8;
    const p=structuredClone(s);h.push(p,80);
    assert.equal(h.read(80,p,0).players[1].x,.8);
  }
});
function pose(a, lamp, p, dt=1/60){
  a.scene.position.set(p.x,0,p.z);
  const bodyTurn=a.steer(p,dt,false);
  a.scene.rotation.y=bodyTurn.angle;
  a.play(p.motion,dt,{...p,bodyTurn});
  lamp(p,dt,false);
}
test("all Full/Lite observer rigs re-enter with a fresh pose, lamp and garment state",async()=>{
  for(const role of roles)for(const tier of ["models","lite"]){
    const a=animateCast(role,await loadCast(role,tier),tier==="lite"),
      b=animateCast(role,await loadCast(role,tier),tier==="lite"),
      lamp=fieldLamp(a.scene), freshLamp=fieldLamp(b.scene),
      observe=observedPose(a,lamp.reset), fresh=observedPose(b,freshLamp.reset);
    const p={id:2,role,x:0,z:0,yaw:0,direction:Math.PI,stride:0,boost:1,energy:85,motion:"Sprint",light:true,pitch:-.2};
    for(let i=0;i<60;i++){
      p.z-=.045;p.stride+=.05;
      assert.equal(observe(p),i===0);
      pose(a,lamp,p);
    }
    observe(undefined);
    Object.assign(p,{x:2,z:1,yaw:.9,stride:12,boost:0,motion:"Idle",pitch:.3,light:false});
    assert.equal(observe(p),true);assert.equal(fresh(p),true);
    pose(a,lamp,p);pose(b,freshLamp,p);
    for(const name of ["FootL","FootR","Head","HandL","HandR","Field lamp"]){
      const left=a.scene.getObjectByName(name),right=b.scene.getObjectByName(name);
      assert.ok(left.getWorldPosition(new T.Vector3()).distanceTo(right.getWorldPosition(new T.Vector3()))<.005,role+" "+tier+" "+name);
      assert.equal(left.visible,right.visible);
    }
    const garment=a.scene.children.find(m=>m.morphTargetDictionary?.Inhale!=null);
    assert.ok(Math.abs(garment.morphTargetInfluences[0])<=.001);
    assert.equal(observe(p),false);
    assert.equal(observe({...p,x:p.x+4}),true);
    assert.equal(observe({...p,x:p.x+4,id:7}),true);
  }
});
test("secondary motion is bounded in tight poses and ordinary running is unchanged",()=>{
  assert.equal(clothEnvelope("Sprint",{}),1);
  assert.equal(clothEnvelope("Sprint",{vault:{}}),.22);
  assert.equal(clothEnvelope("Idle",{gesture:{partner:0}}),.22);
  assert.equal(clothEnvelope("Sneak",{}),.45);
  assert.equal(clothEnvelope("Idle",{},1),.35);
});
test("decorative reach arc retracts against a blocking proxy without moving contact",()=>{
  const arm=new T.Object3D(), proxies=[[new T.Vector3(),.02]],
    path={x:-.04,y:.02,z:0,roll:.2},
    clearance={viewClear:p=>p.x>=-.015};
  assert.equal(clearReachArc(arm,path,clearance,proxies),.25);
  assert.ok(Math.abs(arm.position.x+.01)<1e-8);
  arm.position.set(0,0,0);arm.quaternion.identity();
  assert.equal(clearReachArc(arm,{x:0,y:0,z:0,roll:0},clearance,proxies),1);
  assert.equal(arm.position.length(),0);
  assert.equal(clearReachArc(arm,path,null,proxies),1);
  const before=arm.position.clone();
  assert.equal(clearReachArc(arm,path,clearance,proxies),0);
  assert.ok(arm.position.equals(before));
});
