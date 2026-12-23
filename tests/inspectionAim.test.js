import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { controls } from "../src/engine/controls.js";
import { gripFrame } from "../src/engine/grip.js";
import { durations } from "../shared/gestures.js";

test("a second pointer cannot steal a flick, stow freezes it, reduced motion is direct", t => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  const canvas = Object.assign(new EventTarget(), {
    focus() {}, setPointerCapture() {}, hasPointerCapture: () => true
  });
  const input = controls(canvas, false, 1.2);
  const event = (type, pointerId, clientX, clientY) =>
    canvas.dispatchEvent(Object.assign(new Event(type), {pointerId, clientX, clientY}));
  const view = {active:true};
  input.inspect(view, .016);
  event("pointerdown", 1, 50, 50);
  event("pointerdown", 2, 700, 10);
  event("pointermove", 2, 300, 10);
  input.inspect(view, .016);
  assert.equal(view.spin, 0);
  event("pointermove", 1, 500, 450);
  input.inspect(view, .016);
  assert.ok(Math.abs(Math.hypot(view.spin, view.tip)-.128)<1e-8);
  const frozen = {...view, active:false};
  input.inspect(frozen, .04);
  assert.equal(view.spin, frozen.spin);
  input.inspect(null,.016);
  input.inspect(view,.016,true);
  assert.equal(view.spin,0);
  event("pointermove", 1, 0, 0);
  input.inspect(view,.016,true);
  assert.deepEqual([view.spin,view.tip],[-.66,.31]);
  assert.deepEqual(input.look(),[1.2,0]);
  event("pointercancel",1);
  event("pointermove",1,900,900);
  input.inspect(view,.016,true);
  assert.equal(view.spin,-.66);
  input.dispose();
});

test("held record, extended insert and cell stay inside the screen throughout rotation", () => {
  for (const aspect of [16/9,1.5,1,393/820,360/800])
    for (const key of ["record","cell"])
      for (let i=-10; i<=10; i++) for(let j=-5;j<=5;j++){
        const frame=gripFrame({gesture:{kind:"collect",[key]:1,collected:true,
          remaining:durations.collect*.29}}, {contact:new Vector3(0,0,-1),
          inspection:{active:true,mix:1,spin:i*.066,tip:j*.062}},aspect);
        const file=key==="record";
        for(const x of [-1,1]) for(const y of [-1,1]) for(const z of [-1,1]){
          const corner=new Vector3(x*(file?.227:.1),file?(y===1?.403:-.28):y*.11,z*(file?.031:.062))
            .multiplyScalar(frame.size).applyQuaternion(frame.turn).add(frame.center);
          const half=-corner.z*Math.tan(29*Math.PI/180);
          const X=corner.x/half/aspect, Y=corner.y/half;
          assert.ok(Math.abs(X)<.94 && Math.abs(Y)<.76,JSON.stringify({key,aspect,X,Y,i,j}));
        }
      }
});
