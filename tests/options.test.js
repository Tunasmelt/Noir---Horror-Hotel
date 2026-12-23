import test from "node:test";
import assert from "node:assert/strict";
import {change,settings,subscribe,normalize,defaults,remap,standardKeys,actions} from "../src/settings.js";
import {createMixer} from "../src/engine/mixer.js";
import {readFileSync} from "node:fs";
import {controls} from "../src/engine/controls.js";

test("preferences reject malformed types, unsafe ranges and duplicate actions",()=>{
  const bad=normalize({keys:{...standardKeys,KeyA:"KeyC"},fov:999,master:-10,steps:Infinity,mono:"false",quality:"bad"});
  assert.deepEqual(bad,{...defaults,fov:85,master:0});
  const keys=remap(standardKeys,"KeyA","KeyE");
  assert.equal(keys.KeyE,"KeyA");
  assert.equal(new Set(Object.values(keys)).size,Object.keys(actions).length);
  assert.deepEqual(normalize({keys}).keys,keys);
  let changes=0;
  const stop=subscribe(()=>changes++);
  change({steps:0});stop();change(defaults);
  assert.equal(changes,1);
});
test("a changed key fires once and opening the menu clears held movement and use",t=>{
  globalThis.window=new EventTarget();
  globalThis.document=new EventTarget();
  t.after(()=>{delete globalThis.window;delete globalThis.document;change(defaults);});
  const input=controls(new EventTarget(),false,0);
  change({keys:remap(standardKeys,"KeyE","KeyG")});
  const down=code=>window.dispatchEvent(Object.assign(new Event("keydown"),{code}));
  down("KeyE");assert.equal(input.read(.04).use,false);
  down("KeyG");assert.equal(input.read(.04).use,true);
  assert.equal(input.read(.04).use,false);
  down("KeyW");input.block(true);down("KeyW");down("KeyG");
  assert.equal(input.holding(),false);
  assert.equal(input.read(.04).z,0);input.dispose();
});
test("independent mixer buses, mute, downmix and compression",()=>{
  const param=()=>({setTargetAtTime(v){this.value=v;}});
  const node=()=>({gain:param(),connect(n){return n;}});
  const ctx={createGain:node,createDynamicsCompressor:()=>({...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()})};
  const m=createMixer(ctx,defaults);
  m.apply({...defaults,master:50,mono:true,night:true,steps:0,music:30});
  assert.equal(m.channels.music.gain.value,.3);
  assert.equal(m.channels.steps.gain.value,0);
  assert.equal(m.channels.effects.gain.value,1);
  assert.equal(m.master.channelCount,1);
  assert.equal(m.limiter.threshold.value,-26);
  assert.equal(m.master.gain.value,.36);
  m.apply({...defaults,muted:true});assert.equal(m.master.gain.value,0);
});
test("bundled WAVs decode as mono PCM with headroom and a clean rain seam",()=>{
  for(const name of ["rain","paper","bell"]){
    const b=readFileSync("public/audio/"+name+".wav");
    assert.equal(b.toString("ascii",0,4),"RIFF");
    assert.equal(b.readUInt16LE(22),1);assert.equal(b.readUInt32LE(24),24000);
    const a=new Int16Array(b.buffer,b.byteOffset+44,(b.length-44)/2);
    let peak=0;
    for(const v of a)peak=Math.max(peak,Math.abs(v));
    assert.ok(peak>5000&&peak<30000);
    if(name==="rain")assert.ok(Math.abs(a[0]-a.at(-1))<5000);
  }
});
