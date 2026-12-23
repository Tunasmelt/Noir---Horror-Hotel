import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { cropBody, positionBody } from "../src/engine/body.js";
import { floorElevation, soleSamples, footPlacement } from "../src/engine/footPlacement.js";

const dt = 1/60;
const point = new T.Vector3();
function fullSoles(scene) {
  const shoe = scene.getObjectByName("Footwear");
  const indices = [...new Set(shoe.geometry.index.array)];
  const position = shoe.geometry.attributes.position;
  const sides = ["L","R"].map(side => indices.filter(i => (position.getX(i)<0) === (side==="L")));
  return () => sides.map(ids => Math.min(...ids.map(i => {
    shoe.getVertexPosition(i, point);
    shoe.localToWorld(point);
    return point.y - floorElevation(point.x,point.z);
  })));
}
test("walkable floor elevations match the rendered major surfaces, not acoustic material alone", () => {
  assert.equal(floorElevation(0,5), .0165);
  assert.equal(floorElevation(2,5), 0);
  assert.equal(floorElevation(-9.77,6.42), .013);
  assert.equal(floorElevation(9,5), .012);
  assert.equal(floorElevation(11,-18), .01);
  assert.equal(floorElevation(15.4,-16), 0);
  assert.equal(floorElevation(40,0), .0235);
  assert.equal(floorElevation(-40,2), 0);
});
test("actual Full and Lite shoes clear major floor surfaces through walk, sprint, crouch and limp", async () => {
  let count=0, worstGap=Infinity, maxProxyError=0, maxSwing=0;
  for (const role of roles) for (const folder of ["models","lite"]) {
    const rig = await loadCast(role,folder), actor = animateCast(role,rig,folder==="lite");
    cropBody(actor.scene);
    const samples=soleSamples(actor.scene);
    assert.ok(samples.every(s=>s.indices.length>=8 && s.indices.length<=180));
    const scan=fullSoles(actor.scene);
    const p={id:1,role,x:0,z:5,yaw:0,direction:Math.PI,stride:0,motion:"Idle",energy:100,boost:0};
    for(const mode of ["Idle","Walk","Sprint","Crouch","Sneak","Limp"]) {
      Object.assign(p,{motion:mode,low:mode==="Crouch"||mode==="Sneak",injured:mode==="Limp"?3:0,boost:mode==="Sprint"?1:0});
      for(let frame=0;frame<72;frame++) {
        if (["Walk","Sprint","Sneak","Limp"].includes(mode)) {
          p.stride+=1/36; p.z-=.025;
        }
        positionBody(actor,p,0,dt,false);
        actor.scene.updateMatrixWorld(true);
        const gaps=scan();
        worstGap=Math.min(worstGap,...gaps);
        assert.ok(Math.min(...gaps)>-.016, role+" "+folder+" "+mode+" "+frame+" "+gaps);
        // Proxy error compares the sparse sampled soles with every shoe vertex.
        for(let j=0;j<2;j++) {
          const proxy=samples[j].gap();
          maxProxyError=Math.max(maxProxyError,Math.abs(proxy.gap-gaps[j]));
          assert.ok(proxy.gap-gaps[j]<.014, role+" "+folder+" "+mode+" "+frame+" "+j+" proxy="+proxy.gap+" full="+gaps[j]);
        }
        if(mode==="Sprint") maxSwing=Math.max(maxSwing,...gaps);
        count+=2;
      }
    }
  }
  assert.ok(maxSwing>.18,"sprint swing must survive floor correction");
  console.log({wholeShoeScans:count,worstGap,maxProxyError,maxSwing});
});
test("stance anchors survive small stop and turn changes but clear on a cut, reduced motion or interaction",async()=>{
  const rig=await loadCast("Detective"),a=animateCast("Detective",rig);
  cropBody(a.scene);
  const ground=footPlacement(a.scene);
  const p={id:1,x:0,z:5,yaw:0,motion:"Idle",stride:0,energy:100};
  a.scene.position.set(p.x,0,p.z);
  a.scene.rotation.y=Math.PI;
  a.play("Idle",dt,p);
  const start=ground(p,false).map(f=>f.anchor?.clone());
  assert.ok(start.every(Boolean));
  const before=rig.bones.FootL.getWorldPosition(new T.Vector3());
  // Reauthor the same idle pose at a slightly displaced body transform.
  a.scene.position.x+=.05;
  a.play("Idle",dt,p);
  const after=ground(p,false);
  assert.ok(after.every(f=>f.anchor && f.weight>.9));
  assert.ok(after[0].anchor.distanceTo(start[0])<1e-8);
  assert.ok(rig.bones.FootL.getWorldPosition(new T.Vector3()).distanceTo(before)<.025);
  a.scene.position.x=10;p.x=10;a.play("Idle",dt,p);
  const cut=ground(p,false);
  assert.ok(cut.every(f=>f.anchor && f.anchor.x>9));
  assert.ok(ground(p,true).every(f=>!f.anchor));
  for(const guard of [{vault:{}},{gesture:{}},{camera:"linen"},{cover:{}},{caught:true},{injured:2,low:true}])
    assert.ok(ground({...p,...guard},false).every(f=>!f.anchor));
});
test("returning to the local body snaps to the current stance instead of blending stale sprint legs",async()=>{
  const rig=await loadCast("Detective"),a=animateCast("Detective",rig);
  cropBody(a.scene);
  const p={id:1,x:0,z:5,yaw:0,direction:Math.PI,motion:"Sprint",boost:1,stride:1.5,energy:100};
  for(let i=0;i<60;i++) positionBody(a,p,0,dt,false);
  p.motion="Crouch";p.low=true;p.boost=0;p.stride=0;
  positionBody(a,p,0,dt,false,undefined,undefined,true);
  const reference=await loadCast("Detective"),b=animateCast("Detective",reference);
  cropBody(b.scene);
  positionBody(b,p,0,dt,false);
  for(const joint of ["Hips","ThighL","ThighR","ShinL","ShinR","FootL","FootR"]) {
    const x=rig.bones[joint].getWorldPosition(new T.Vector3()),y=reference.bones[joint].getWorldPosition(new T.Vector3());
    assert.ok(x.distanceTo(y)<.025,joint+" "+x.distanceTo(y));
  }
});

test("turning, side-step, raised-floor crossing and interrupted return keep the capsule untouched",async()=>{
  const { start } = await import("../shared/match.js");
  const state=start([1,2]);
  let scans=0,worst=Infinity,peakAnchorTravel=0;
  for(const role of roles) for(const tier of ["models","lite"]){
    const rig=await loadCast(role,tier),a=animateCast(role,rig,tier==="lite");
    cropBody(a.scene);
    const scan=fullSoles(a.scene);
    const p={id:1,role,x:1.07,z:5,yaw:0,direction:Math.PI/2,stride:0,motion:"Walk",boost:0,energy:100};
    let oldAnchor;
    for(let i=0;i<160;i++){
      if(i<30){p.x+=.022;p.stride+=.03;}
      else if(i<75){p.motion="Idle";p.yaw+=(Math.PI/2)/45;}
      else if(i<110){p.motion="Sneak";p.low=true;p.direction=0;p.z+=.022;p.stride+=.035;}
      else if(i<135){p.motion="Idle";p.low=false;p.yaw-=.024;}
      else {p.x=2.2;p.z=6.8;p.motion="Crouch";p.low=true;}
      const before=structuredClone(p);
      const feet=positionBody(a,p,p.yaw,dt,i>=135,undefined,state,i===135);
      assert.deepEqual(p,before);
      a.scene.updateMatrixWorld(true);
      const gaps=scan();worst=Math.min(worst,...gaps);
      assert.ok(Math.min(...gaps)>-.018,role+" "+tier+" "+i+" "+gaps);
      if(feet[0].anchor && oldAnchor && i<135) peakAnchorTravel=Math.max(peakAnchorTravel,feet[0].anchor.distanceTo(oldAnchor));
      oldAnchor=feet[0].anchor?.clone();
      if(i>=135)assert.ok(feet.every(f=>!f.anchor));
      scans+=2;
    }
  }
  console.log({turnAndBoundaryScans:scans,minGap:worst,peakAnchorTravel});
});
