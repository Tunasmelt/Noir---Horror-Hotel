import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {staticBatches} from "../src/engine/staticBatches.js";
import {drawClock} from "../src/engine/quality.js";
import {controller,stick} from "../src/engine/gamepad.js";
import {defaults,normalize,standardTouch,swapTouch} from "../src/settings.js";
test("turning back restores instance order and colors",()=>{
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3);
  m.userData.fixedBatch=true;
  [-4,5,-8].forEach((z,i)=>{
    m.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,z));
    m.setColorAt(i,new T.Color(i/4,0,0));
  });
  const camera=new T.PerspectiveCamera(70,1,.1,100),update=staticBatches([m],camera);
  for(const y of [0,Math.PI,0]){
    camera.rotation.y=y;update();
    assert.equal(m.count,y?1:2);
    assert.equal(m.instanceColor.array[y?0:3],y?.25:.5);
    assert.equal(m.instanceMatrix.array[y?14:30],y?5:-8);
  }
});
test("frame cap recovers from idle and follows setting changes",()=>{
  const draw=drawClock();
  assert.equal(Array.from({length:120},(_,i)=>draw(i*1000/120,30)).filter(Boolean).length,30);
  assert.ok(draw(10000,30));assert.ok(!draw(10001,30));assert.ok(draw(10002,0));
});
test("controller requires neutral and emits one action per press",()=>{
  const p=controller(),events=[],pad={index:0,mapping:"standard",axes:[0,0,0,0],buttons:[{pressed:true}]};
  const tick=()=>p.poll(pad,defaults,.04,k=>events.push(k),()=>{});
  tick();pad.buttons[0].pressed=false;tick();pad.buttons[0].pressed=true;tick();tick();
  assert.deepEqual(events,["KeyE"]);assert.ok(p.held.has("KeyE"));
  pad.connected=false;tick();assert.equal(p.held.size,0);
  pad.connected=true;tick();assert.equal(events.length,1);
  assert.equal(stick(.1,.2),0);assert.equal(stick(-1,.2),-1);
});
test("touch permutations preserve every action and discard corrupted layouts",()=>{
  const touch=swapTouch(standardTouch,0,"KeyE");
  assert.deepEqual(normalize({touch}).touch,touch);
  assert.equal(touch[5],"KeyA");
  touch[5]="KeyE";assert.deepEqual(normalize({touch}).touch,standardTouch);
});
