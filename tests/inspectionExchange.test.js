import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { inspectionExchangeClock,inspectionExchange,lowerLamp,supportDrop } from "../src/engine/inspectionExchange.js";
import { gripFrame } from "../src/engine/grip.js";
import { inspection } from "../src/engine/inspection.js";
import { pickupPresentation } from "../src/engine/pickupPresentation.js";
import { action,start,resolve } from "../shared/match.js";
import { durations } from "../shared/gestures.js";
import { bindHands } from "../src/engine/viewRig.js";
import { loadCast,roles } from "./castFixture.js";
import { lamp,lit } from "../shared/battery.js";
import { mountLamp } from "../src/engine/pressure.js";
const V=(x,y,z)=>new T.Vector3(x,y,z);
const tan=Math.tan(29*Math.PI/180);
const frameFor=(key,aspect,spin=0,pad)=>gripFrame({gesture:{kind:"collect",collected:true,[key]:1,remaining:durations.collect*.29}},
  {contact:V(.02,-.14,-1.16),fov:75,inspection:{mix:1,spin,tip:spin*.41,active:true}},aspect,pad);
const poseLeft=(left,f)=>{left.position.copy(f.wrist);left.quaternion.copy(f.rotation);left.updateWorldMatrix(true,false);};
const home=(right,aspect,on=true)=>{right.position.set(Math.min(.305,.213*aspect),-.288+.061*Number(on),-.572);right.rotation.set(.04+.24*Number(on),.37,-.43,"YXZ");};
const point=(m)=>new T.Vector3().setFromMatrixPosition(m);
const worldTarget=(f,left)=>point(f.mirror.clone().multiply(left.matrixWorld));

test("exchange has a fully hidden boundary at every sampled render rate; short holds reverse without a support pop",()=>{
  let samples=0;
  for(const hz of [10,30,60,120]){
    const clock=inspectionExchangeClock(),dt=1/hz;let previous=0,switched=0,elapsed=0;
    while(previous<1){const x=clock.step(true,dt);elapsed+=dt;
      assert.ok(x.phase>=previous && x.lower>=0&&x.lower<=1);
      if(x.support&&!switched){assert.equal(x.phase,.5);assert.equal(x.lower,1);assert.equal(x.amount,0);switched++;}
      previous=x.phase;samples++;
    }
    assert.equal(switched,1);assert.ok(elapsed>=.25-1e-8&&elapsed<.25+2*dt+1e-8);
    elapsed=0;switched=0;while(previous>0){const x=clock.step(false,dt);elapsed+=dt;
      assert.ok(x.phase<=previous);if(!x.support&&!switched){assert.equal(x.phase,.5);assert.equal(x.lower,1);switched++;}
      previous=x.phase;samples++;
    }
    assert.equal(switched,1);assert.ok(elapsed>=.31-1e-8&&elapsed<.31+2*dt+1e-8);
    clock.reset();clock.step(true,.025);assert.equal(clock.step(false,.01).support,false);
    for(let i=0;i<30;i++)assert.equal(clock.step(false,dt).support,false);
    assert.equal(clock.step(true,dt,true).amount,1);assert.equal(clock.step(false,dt,true).lower,0);
  }
  console.log({clockSamples:samples});
});

test("release freezes the support wrist even when the left hand begins another action, then restores lamp",()=>{
  for(const aspect of [16/9,393/820])for(const key of ["record","cell"]){
    const left=new T.Group(),f=frameFor(key,aspect,.66),swap=inspectionExchange();poseLeft(left,f);
    let x;for(let i=0;i<30;i++)x=swap.apply(f,left,{active:true},1/60);
    assert.equal(x.amount,1);const current=worldTarget(x.frame,left);
    // Remove the held item/left gesture entirely on an interruption. The right
    // support stays at the old camera-relative transform, not the new wrist.
    left.position.set(-.5,-.7,-.25);left.rotation.set(.5,-.9,.4);left.updateWorldMatrix(true,false);
    x=swap.apply(undefined,left,undefined,0);assert.equal(x.frame.supportFrozen,true);
    assert.ok(current.distanceTo(worldTarget(x.frame,left))<1e-7);
    let y=current.y;for(let i=0;i<30;i++){
      x=swap.apply(undefined,left,undefined,1/60);
      if(x.support){const q=worldTarget(x.frame,left);assert.ok(q.y<=y+1e-8);y=q.y;}
    }
    assert.equal(x.phase,0);assert.equal(x.frame,undefined);
    // No confirmed frame means no support even if stale input says hold.
    for(let i=0;i<20;i++)assert.equal(swap.apply(undefined,left,{active:true},.02).support,false);
    poseLeft(left,f);for(let i=0;i<20;i++)swap.apply(f,left,{active:true},.025);
    assert.equal(swap.apply(undefined,left,undefined,.02,false,true).phase,0);
  }
});

test("both skinned wrist poses are below the frustum at the prop swap; full support pad and lamp pose remain calibrated",async()=>{
  let min=Infinity,maxPad=0,samples=0,vertices=0;
  const at=V(0,0,0),index=(m,i,j)=>m.geometry.attributes.skinIndex.getComponent(i,j);
  for(const role of roles)for(const tier of ["hands","hands-lite"]){
    const {scene,bones}=await loadCast(role,tier),mesh=scene.getObjectByProperty("isSkinnedMesh",true);
    const arms=[{g:new T.Group()},{g:new T.Group()}],left=arms[0].g,right=arms[1].g;
    const rig=bindHands(scene,arms,role,tier==="hands-lite");
    const ids=[];for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      let w=0;for(let j=0;j<4;j++)if(mesh.skeleton.bones[index(mesh,i,j)]?.name.endsWith("L"))w+=mesh.geometry.attributes.skinWeight.getComponent(i,j);
      if(w>.99)ids.push(i);
    }
    assert.ok(ids.length>100);
    function below(){scene.updateMatrixWorld(true);
      for(const i of ids){mesh.getVertexPosition(i,at);at.applyMatrix4(mesh.matrixWorld);
        if(at.z<-.01){const gap=-at.y+at.z*tan;vertices++;min=Math.min(min,gap);assert.ok(gap>.001,role+" "+tier+" "+gap);}
      }
    }
    for(const key of ["record","cell"])for(const aspect of [16/9,393/820])for(const spin of [-.66,.66]){
      const f=frameFor(key,aspect,spin,rig.pad),swap=inspectionExchange();poseLeft(left,f);home(right,aspect);rig(0,0,0);scene.updateMatrixWorld(true);const lampHome=bones.Thumb3L.matrixWorld.clone();
      let x;do{x=swap.apply(f,left,{active:true},1/60);}while(!x.support);
      assert.equal(x.phase,.5);assert.equal(x.frame.supportAmount,0);
      // Check the actual (unshaded) right-hand mesh at the support boundary.
      home(right,aspect);lowerLamp(right,x.lower);rig(1,f.curl,0,0,f.item,x.frame);below();
      // The lamp side at the same boundary also lies below the view.
      rig(1,f.curl,0,0,f.item,{...f,mirror:null});below();
      // Check a conservative sphere at each mounted lamp end as well.
      const torch=new T.Group();right.add(torch);mountLamp(torch);right.updateMatrixWorld(true);
      for(const z of [-.185,.143]){const q=torch.localToWorld(V(0,0,z));assert.ok(-q.y+q.z*tan>.085);}
      right.remove(torch);
      for(let i=0;i<20;i++)x=swap.apply(f,left,{active:true},1/60);
      rig(1,f.curl,0,0,f.item,x.frame);scene.updateMatrixWorld(true);
      const a=V(-.015,-.013,.002).applyMatrix4(bones.Thumb3R.matrixWorld).sub(f.center).applyQuaternion(f.turn.clone().invert());
      const b=V(.015,-.013,.002).applyMatrix4(bones.Thumb3L.matrixWorld).sub(f.center).applyQuaternion(f.turn.clone().invert());
      const err=Math.hypot(a.x+b.x,a.y-b.y,a.z-b.z);maxPad=Math.max(maxPad,err);assert.ok(err<.001);
      for(let i=0;i<30;i++)x=swap.apply(undefined,left,undefined,1/60);
      home(right,aspect);rig(0,0,0,0,undefined,x.frame);scene.updateMatrixWorld(true);assert.ok(lampHome.equals(bones.Thumb3L.matrixWorld));samples++;
    }
  }
  console.log({rigSamples:samples,skinnedVertices:vertices,minimumBoundaryClearanceMetres:min,maxThumbSymmetryErrorMetres:maxPad});
});

test("brief pending hold waits for late authoritative inspection, never creates an extra award or stalls forever",()=>{
  for(const cell of [true,false]){
    const s=start([0,1]),p=s.players[1];Object.assign(p,cell?{x:2.24,z:-.04,yaw:-Math.PI/2,battery:12}:{x:-11,z:3.47,yaw:0});
    action(s,p)[1]();resolve(s,.34);const present=pickupPresentation(),exam=inspection();
    let v=present(s,p,undefined,.02,true);assert.equal(v.phase,.4);
    // Stall the server after award while local clock would normally stow.
    for(let i=0;i<12;i++)v=present(s,p,undefined,.03,true);
    assert.equal(v.phase,.71);assert.equal(v.inspection,undefined);
    resolve(s,.24);const item=exam.step(s,p,true,.03);
    assert.ok(item.active);v=present(s,p,item,.03,true);assert.equal(v.phase,.71);assert.ok(v.inspection.active);
    for(let i=0;i<30;i++){resolve(s,.03);v=present(s,p,exam.step(s,p,false,.03),.03,false);}
    assert.equal(v.key,undefined);assert.equal(cell?s.taken.length:s.found.length,1);
    const another=start([0,1]),q=another.players[1];Object.assign(q,{x:-11,z:3.47,yaw:0});action(another,q)[1]();resolve(another,.34);
    const waiting=pickupPresentation();waiting(another,q,undefined,.04,true);
    for(let i=0;i<60;i++)v=waiting(another,q,undefined,.04,true);
    assert.equal(v.key,undefined);assert.equal(another.found.length,1);
  }
});

test("lamp switch, charge and guarded inspection remain authoritative through entry and interruption",()=>{
  const s=start([0,1]),p=s.players[1];Object.assign(p,{x:2.24,z:-.04,yaw:-Math.PI/2,battery:12,light:false});
  action(s,p)[1]();resolve(s,.57);const exam=inspection(),swap=inspectionExchangeClock();
  assert.ok(exam.step(s,p,true,.02).active);assert.equal(p.battery,72);
  for(let i=0;i<30;i++)swap.step(true,.02);assert.equal(lit(p),false);
  lamp(p,true,.2);assert.equal(lit(p),true);const charge=p.battery;
  for(let i=0;i<30;i++)swap.step(false,.02);assert.equal(p.battery,charge);assert.equal(lit(p),true);
  for(const flag of [{cover:{}},{motion:"Crawl"},{motion:"Prone"},{gesture:{kind:"assist"}}]){
    const state=structuredClone(s),q=state.players[1],i=inspection();assert.ok(i.step(state,q,true,.02).active);
    Object.assign(q,flag);assert.equal(i.step(state,q,true,.02),undefined);
  }
});
