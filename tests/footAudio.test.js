import test from 'node:test';
import assert from 'node:assert/strict';
import { footfalls, stepMix } from '../src/engine/footAudio.js';
import { sample } from '../src/engine/sound.js';
import { shoeProfiles } from '../src/engine/footSamples.js';
import { mixTargets } from '../src/engine/ambience.js';
import { start } from '../shared/match.js';
import { move } from '../shared/movement.js';
import { snapshots } from '../shared/snapshots.js';
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
function setup() {
  const s=start([0,1]); const p=s.players[1]; s.players=[p];
  Object.assign(p,{x:0,z:5,stride:0,motion:'Walk',direction:Math.PI,boost:0});
  const steps=footfalls(), events=[];
  const read=()=>steps(s,p,0,m=>events.push(m));
  return {s,p,steps,events,read};
}
test('stride crossing samples the rug at contact rather than the frame endpoint',()=>{
  const {p,events,read}=setup();
  Object.assign(p,{x:1.05,stride:.8,direction:0});read();
  Object.assign(p,{x:1.4,stride:1.2});read();
  assert.equal(events.length,1);
  near(events[0].x,1.225);
  assert.equal(events[0].finish,'carpet'); // odd lateral sample 1.322 vs 1.497 at endpoint
  assert.equal(events[0].sequence,1);
  Object.assign(p,{x:1.6,stride:1.8});read();
  Object.assign(p,{x:1.75,stride:2.1});read();
  assert.equal(events[1].finish,'wood');
  assert.ok(events[0].pan>0 && events[1].pan<0);
});
test('prediction rewinds, packet repeats, giant jumps and practice cuts do not replay a footfall',()=>{
  const {p,steps,events,read}=setup();
  for(const stride of [.8,1.04,1.04,.94,1.02,1.35,1.99,2.02]){p.stride=stride;read();}
  assert.deepEqual(events.map(m=>m.sequence),[1,2]);
  p.stride=7.05;read();assert.equal(events.length,2); // missed several
  p.stride=8.02;read();assert.equal(events.at(-1).sequence,8);
  Object.assign(p,{x:9,z:5,stride:9.02});read();assert.equal(events.length,3);
  steps.reset();p.stride=.8;read();p.stride=1.05;read();
  assert.equal(events.at(-1).sequence,1);
});
test('guarded states and return never replay steps; fresh landing only once with its own material',()=>{
  const {p,events,read}=setup();read();
  for(const field of ['hidden','cover','camera','caught','out']){
    p[field]=field==='hidden'?0:true;p.stride+=1;read();
    delete p[field];p.stride+=.04;read();
  }
  assert.equal(events.length,0);
  p.vault={t:.6};read();p.stride+=1;read();
  delete p.vault;Object.assign(p,{landings:1,impact:.2,motion:'Idle'});read();read();
  assert.equal(events.length,1); assert.equal(events[0].kind,'landing'); assert.equal(events[0].finish,'carpet');
  p.landings=0;read();p.landings=1;read();assert.equal(events.length,1);
  p.landings=2;p.impact=0;read();assert.equal(events.length,1);
});
test('moving steps track shared stride at 30, 60 and 120 Hz without changing movement',()=>{
  for(const mode of ['Walk','Sprint','Sneak','Limp']) {
    const results=[];
    for(const hz of [30,60,120]) {
      const {s,p,events,read}=setup();
      p.z=9; p.injured=mode==='Limp'?20:0;
      const k={x:0,z:-1,yaw:0,run:mode==='Sprint',low:mode==='Sneak',light:true};
      read();for(let i=0;i<hz;i++){move(s,p,k,1/hz);const before=JSON.stringify(s);read();assert.equal(JSON.stringify(s),before);}
      assert.equal(events.length,Math.floor(p.stride));
      results.push(events.map(m=>m.sequence));
    }
    assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2]);
  }
});
test('buffered remote footsteps cross the displayed stride and keep doorway and floor gates',()=>{
  const history=snapshots(85),s=start([0,1]),[q,p]=s.players,events=[],steps=footfalls();
  Object.assign(p,{x:3,z:5});Object.assign(q,{x:5,z:5,motion:'Walk',direction:0});
  const snapshotsAt=[];
  for(const [t,stride] of [[0,.7],[40,.9],[80,1.1],[120,1.3]]){
    const state=structuredClone(s);state.time=900-t/1000;state.players[0].stride=stride;history.push(state,t);snapshotsAt.push(state);
  }
  const latest=snapshotsAt.at(-1);
  for(const now of [105,125,135,145,165,185,205]) {const shown=history.read(now,latest,p.id);steps(shown,p,0,m=>events.push(m));}
  assert.equal(events.length,1);assert.equal(events[0].sequence,1);assert.equal(events[0].cutoff,550);
  assert.equal(stepMix(s,p,{...q,x:40},0),undefined);
  assert.equal(stepMix(s,p,{...q,x:20,z:5},0),undefined);
  s.open[3]=true;assert.equal(stepMix(s,p,q,0).cutoff,6200);
});
test('25 deterministic shoe variants have distinct energy and finite, click-free tails',()=>{
  const rate=24000,ctx={sampleRate:rate,createBuffer(_,len){const a=new Float32Array(len);return {getChannelData:()=>a};}};
  const hashes=new Set();let min=1,max=0;
  for(const f of Object.keys(shoeProfiles)) for(const [kind,n] of [['step',3],['landing',2]]) for(let i=0;i<n;i++) {
    const data=sample(ctx,f,kind,i).getChannelData(0),again=sample(ctx,f,kind,i).getChannelData(0);
    assert.deepEqual(data,again);assert.equal(data[0],0);assert.ok(Math.abs(data.at(-1))<.001);
    const peak=data.reduce((m,v)=>Math.max(m,Math.abs(v)),0);min=Math.min(min,peak);max=Math.max(max,peak);
    assert.ok(data.every(Number.isFinite));assert.ok(peak>.13 && peak<1);
    hashes.add(data.reduce((m,v,i)=>m+v*(i+1),0).toFixed(6));
    if(kind==='landing')assert.ok(data.length>rate*shoeProfiles[f].length);
  }
  assert.equal(hashes.size,25);console.log({variants:hashes.size,minPeak:min,maxPeak:max});
});
test('audible breath ramps with sprint boost and stays present during winded recovery; cover softens it',()=>{
  const {s,p}=setup();const quiet=mixTargets(s,p);p.motion='Sprint';p.boost=0;
  near(mixTargets(s,p).breath,quiet.breath);p.boost=.5;const ramp=mixTargets(s,p);p.boost=1;
  assert.ok(mixTargets(s,p).breath>ramp.breath && ramp.breath>quiet.breath);
  p.motion='Idle';p.tired=true;p.energy=2;const winded=mixTargets(s,p);
  p.energy=20;assert.ok(mixTargets(s,p).breath<winded.breath);p.cover={};
  near(mixTargets(s,p).breath,mixTargets(s,{...p,cover:null}).breath*.25);
  p.caught=true;assert.equal(mixTargets(s,p).breath,0);
});
