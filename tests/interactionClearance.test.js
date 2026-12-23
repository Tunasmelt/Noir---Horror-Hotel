import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {interactionClearance,interactionSurfaces,segmentEntry,foldArm} from "../src/engine/interactionClearance.js";
import {gripFrame,setContact} from "../src/engine/grip.js";
import {pickupProjection} from "../src/engine/pickupPresentation.js";
import {action,start,resolve} from "../shared/match.js";
import {aimPoint,doorPose,handlePoint,doorFraction} from "../shared/props.js";
import {durations,gesture} from "../shared/gestures.js";
import {views} from "../src/views.js";
const V=(x,y,z)=>new T.Vector3(x,y,z);
const eye=(x,y,z,yaw=0,pitch=0,fov=75,aspect=16/9)=>{
  const c=new T.PerspectiveCamera(fov,aspect,.05,55);
  c.position.set(x,y,z);c.rotation.set(pitch,yaw,0,"YXZ");c.updateMatrixWorld(true);return c;
};
const desk=interactionSurfaces.find(o=>o.id==="reception");
const empty=()=>start([0,1]);
const close=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);

test("three-dimensional worktop ray allows an over-edge reach but blocks the face and underside",()=>{
  const s=empty(),a=V(0,1.62,-5.28),b=V(.606,1.28,-6.28);
  assert.equal(segmentEntry(a,b,desk),1);
  const upright=interactionClearance(s,eye(a.x,a.y,a.z));
  assert.equal(upright.target(b),true);
  const crouch=interactionClearance(s,eye(0,1,-5.39,.22,-.15));
  assert.equal(crouch.target(V(.7,1.12,-6.41)),false);
  assert.equal(crouch.target(V(.5,1.34,-6.21)),true);
  const front=V(.1,.84,-5.978);
  assert.equal(crouch.target(front),true,"terminal surface contact remains legal");
  assert.equal(crouch.target(V(.1,.84,-6.10)),false,"no entire target-support exemption");
  assert.equal(segmentEntry(V(4,1.3,-5.3),V(4,1.3,-7.3),desk),1);
});

test("door leaves use the current oriented panel from either side; shutter uses its actual vertical gap",()=>{
  const s=empty(),i=1;
  for(const side of [-1,1]){
    const cam=eye(-4+side,1.62,5,side*Math.PI/2,-.35);
    const c=interactionClearance(s,cam);
    assert.equal(c.target(handlePoint(i,0,side)),true);
    assert.equal(c.target(handlePoint(i,0,-side)),false);
  }
  s.open[i]=true;s.hinges={[i]:1};
  for(const fraction of [.25,.5,.75,1]){
    // Freeze the actual fraction by using a blocked swing with equal endpoints
    // at u=0; geometry still uses doorFraction and doorPose, not a closed AABB.
    s.swings={[i]:{from:fraction,remaining:1,duration:1,blocked:true}};
    close(doorFraction(s,i),fraction);
    const d=doorPose(i,fraction,1),n=V(Math.cos(d.angle),0,-Math.sin(d.angle));
    const a=V(d.x,1.4,d.z).addScaledVector(n,.7),b=V(d.x,1.4,d.z).addScaledVector(n,-.7);
    const c=interactionClearance(s,eye(a.x,a.y,a.z),[]);
    assert.ok(c.entry(a,b)<.5);
    const above=V(b.x,2.8,b.z),start=V(a.x,2.8,a.z);
    assert.equal(c.entry(start,above),1);
  }
  delete s.swings;s.shutter={drop:.4};
  const c=interactionClearance(s,eye(3,1,-8.2),[]);
  assert.equal(c.target(V(5,1,-8.2)),true);
  assert.equal(c.entry(V(3,2,-8.2),V(5,2,-8.2))<1,true);
  s.shutter.drop=1;
  assert.equal(interactionClearance(s,eye(3,1,-8.2),[]).target(V(5,1,-8.2)),false);
});

test("existing practice contacts remain clear at authored standing positions across action phases",()=>{
  let contacts=0,locations=0;
  const names=new Set(["Door practice","Evidence practice","Battery practice","Guest drawer","Kitchen cupboard","Desk bell","Telephone","Generator restart","Night watch","Roof lift","Heron drawer","Swift drawer","Staff passage","Security shutter","Gallery lights","Linen camera","Kitchen extractor","Washer","Basement lift"]);
  for(const [name,x,z,yaw,pitch] of views){
    if(!names.has(name))continue;
    const s=empty(),p=s.players[1];Object.assign(p,{x,z,yaw,battery:12});
    const use=action(s,p);assert.ok(use,name);use[1]();const cam=eye(x,1.62,z,yaw,pitch);locations++;
    for(let i=0;i<110&&p.gesture;i++){
      const target=aimPoint(s,p);
      if(target&&gesture(p).reach>.5){
        const before=structuredClone(s),c=interactionClearance(s,cam);
        assert.equal(c.target(target),true,name+" at "+i);
        assert.deepEqual(s,before);contacts++;
      }
      resolve(s,.025);
    }
  }
  assert.equal(locations,names.size);assert.ok(contacts>=300);console.log({locations,contacts});
});

test("an occluded contact suppresses the old reach, and an obstructed award cannot replay its old anchor",()=>{
  const s=empty(),cam=eye(-3,1.62,5,Math.PI/2,-.38),p=s.players[1];
  Object.assign(p,{x:-3,z:5,yaw:Math.PI/2});
  const own=handlePoint(1,0,1),far=handlePoint(1,0,-1);
  p.gesture={kind:"push",door:1,side:1,duration:.7,remaining:.45};
  const pose={clearance:interactionClearance(s,cam)};
  setContact(p,pose,cam,own,null,s);assert.ok(pose.contact);
  const blocked={clearance:pose.clearance};
  setContact(p,blocked,cam,far,null,s);assert.equal(blocked.reachBlocked,true);
  assert.equal(gripFrame(p,blocked,16/9),undefined);
  const projection=pickupProjection();
  p.gesture={kind:"collect",record:0,remaining:durations.collect*.65};
  projection.apply(p,{...pose,pickupKey:"aw"});
  p.gesture.collected=true;p.gesture.remaining=durations.collect*.6;
  const blockedAward={...blocked,pickupKey:"aw",pickupFirstAward:true};
  projection.apply(p,blockedAward);
  assert.equal(gripFrame(p,blockedAward,16/9),undefined);
  const later={...pose,pickupKey:"aw"};projection.apply(p,later);
  assert.equal(gripFrame(p,later,16/9),undefined);
});

test("tight-space carry shrinks centre and item together and re-solves the authored grip",()=>{
  const s=empty();let count=0,min=1;
  for(const aspect of [16/9,393/820])for(const fov of [75,79])for(const type of ["record","cell"]){
    // Close to the closed leaf, a carried item cannot remain at its previous depth.
    const c=interactionClearance(s,eye(-3.48,1.62,5,Math.PI/2,0,fov,aspect));
    const p={gesture:{kind:"collect",collected:true,[type]:1,remaining:durations.collect*.29}};
    const pose={contact:V(0,-.2,-1.3),fov,inspection:{mix:.9,spin:.35,tip:.15}};
    const normal=gripFrame(p,pose,aspect),safe=gripFrame(p,{...pose,clearance:c},aspect);
    assert.ok(safe?.show);const k=safe.size/normal.size;assert.ok(k<1&&k>=.32);min=Math.min(k,min);
    close(safe.center.x/safe.center.z,normal.center.x/normal.center.z);
    close(safe.center.y/safe.center.z,normal.center.y/normal.center.z);
    assert.ok(safe.wrist.clone().add(safe.pad.clone().applyQuaternion(safe.rotation)).distanceTo(safe.grip)<1e-8);
    assert.equal(c.viewClear(safe.center,(type==="record"?.36:.18)*safe.size+.012*k),true);
    count++;
    p.gesture.remaining=durations.collect*.6;
    const original=gripFrame(p,pose,aspect),award=gripFrame(p,{...pose,clearance:c},aspect);
    assert.ok(original.center.distanceTo(award.center)<1e-8);
  }
  console.log({carrySamples:count,minScale:min});
});

test("free wrist and mounted lamp fold away from a nearby solid, then recover without changing state",()=>{
  const s=empty(),c=interactionClearance(s,eye(-3.49,1.62,5,Math.PI/2)),clear=interactionClearance(s,eye(0,1.62,5));
  const proxies=[[V(0,0,-.18),.047],[V(0,0,.13),.032],[V(0,0,0),.063]],base=V(.24,-.22,-.56),a=new T.Group();
  a.position.copy(base);const snapshot=structuredClone(s);
  assert.equal(c.viewClear(base,.063),false);
  const tuck=foldArm(a,c,proxies,0,1/60,false);assert.ok(tuck>0);
  for(const [offset,r] of proxies)assert.equal(c.viewClear(a.position.clone().add(offset),r),true);
  const mount={x:.105,y:-.1,z:-.06};assert.deepEqual(clear.lampOrigin(mount),mount);
  for(const hz of [30,60,120]){
    let f=tuck;for(let i=0;i<hz/2;i++){
      a.position.copy(base);const next=foldArm(a,clear,proxies,f,1/hz,false);assert.ok(next<=f);f=next;
    }
    assert.equal(f,0);
  }
  a.position.copy(base);assert.equal(foldArm(a,clear,proxies,tuck,1/60,true),0);
  assert.deepEqual(s,snapshot);
});
