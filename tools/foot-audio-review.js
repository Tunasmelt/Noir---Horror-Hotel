// Reproducible synthetic Foley audition from shared movement and the exact
// runtime cue graph. No microphone, imported clips or scripted sound times.
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const path=process.argv[2], report=process.argv[3];
if(!path||!report)throw Error('Usage: node tools/foot-audio-review.js output.wav report.json');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const page=await browser.newPage();
  await page.goto(process.env.NOIR_URL||'http://localhost:3000');
  const result=await page.evaluate(async()=>{
    const {sample,playCue}=await import('/src/engine/sound.js');
    const {footfalls}=await import('/src/engine/footAudio.js');
    const {mixTargets,synth}=await import('/src/engine/ambience.js');
    const {move}=await import('/shared/movement.js');
    const {start}=await import('/shared/match.js');
    const {floorAt}=await import('/shared/floor.js');
    const rate=24000,seconds=24,ctx=new OfflineAudioContext(2,seconds*rate,rate);
    const master=ctx.createGain();master.gain.value=.72;master.connect(ctx.destination);
    const breath=ctx.createBufferSource(),breathGain=ctx.createGain(),data=synth('breath',rate);
    breath.buffer=ctx.createBuffer(1,data.length,rate);breath.buffer.copyToChannel(data,0);
    breath.loop=true;breathGain.gain.value=0;breath.connect(breathGain).connect(master);breath.start();
    const cues=[],sections=[],steps=footfalls();let now=.25;
    function segment(name,x,z,yaw,duration,{run=false,low=false,vault=false,recovery=0}={}) {
      const s=start([0,1]),p=s.players[1];s.players=[p];
      Object.assign(p,{x,z,yaw,direction:yaw+Math.PI,motion:'Idle',light:false});
      steps.reset();const at=now,previous=cues.length;
      const render=(action,frames)=>{
        for(let i=0;i<frames;i++) {
          move(s,p,{x:0,z:action.move?-1:0,yaw,run:action.run,low:action.low,light:false,vault:action.vault&&i===0},1/60);
          now+=1/60;
          steps(s,p,yaw,m=>{
            playCue(ctx,master,sample(ctx,m.finish,m.kind,m.variant),m,now);
            cues.push({time:+now.toFixed(3),section:name,...m});
          });
          if(i%4===0){const m=mixTargets(s,p);breathGain.gain.setTargetAtTime(m.breath,now,.16);breath.playbackRate.setTargetAtTime(m.pace,now,.18);}
        }
      };
      // Establish a baseline before the first movement crossing.
      steps(s,p,yaw,()=>{});
      render({move:!vault,run,low,vault},Math.round(duration*60));
      if(recovery)render({},Math.round(recovery*60));
      sections.push({name,start:+at.toFixed(3),end:+now.toFixed(3),surface:floorAt(p),cues:cues.length-previous,energy:p.energy});
      breathGain.gain.setTargetAtTime(0,now,.15);now+=.4;
    }
    segment('Carpet walk',0,8.5,0,2.25);
    segment('Wood walk',2,8.5,0,1.9);
    segment('Kitchen tile',5.3,8.3,0,1.65);
    segment('Roof stone',42,3,0,2.2);
    segment('Metal walkway',40,3.2,0,1.65);
    segment('Crouch carpet',0,8.5,0,2.2,{low:true});
    segment('Sprint and recovery',0,8.5,0,2.2,{run:true,recovery:3.1});
    segment('Reception vault landing',0,-5.4,0,1.15,{vault:true});
    master.gain.setValueAtTime(.72,seconds-.15);master.gain.linearRampToValueAtTime(0,seconds);
    const rendered=await ctx.startRendering();
    const frames=rendered.length,bytes=new Uint8Array(44+frames*4),dv=new DataView(bytes.buffer);
    const str=(offset,s)=>{for(let i=0;i<s.length;i++)bytes[offset+i]=s.charCodeAt(i);};
    str(0,'RIFF');dv.setUint32(4,bytes.length-8,true);str(8,'WAVE');str(12,'fmt ');dv.setUint32(16,16,true);
    dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,rate,true);dv.setUint32(28,rate*4,true);
    dv.setUint16(32,4,true);dv.setUint16(34,16,true);str(36,'data');dv.setUint32(40,frames*4,true);
    let peak=0,energy=0;
    for(let c=0;c<2;c++) {const channel=rendered.getChannelData(c);for(let i=0;i<frames;i++){
      const v=channel[i];peak=Math.max(peak,Math.abs(v));energy+=v*v;
      dv.setInt16(44+i*4+c*2,Math.round(Math.max(-1,Math.min(1,v))*32767),true);
    }}
    let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return {wav:btoa(binary),report:{seconds,rate,peak,rms:Math.sqrt(energy/(frames*2)),sections,cues}};
  });
  const r=result.report;
  assert.ok(r.peak>.03 && r.peak<1);
  assert.ok(r.sections.every(s=>s.cues>0));
  assert.deepEqual([...new Set(r.cues.map(c=>c.finish))].sort(),['carpet','metal','stone','tile','wood']);
  assert.equal(r.cues.filter(c=>c.kind==='landing').length,1);
  await writeFile(path,Buffer.from(result.wav,'base64'));
  await writeFile(report,JSON.stringify(r,null,2));
  console.log(JSON.stringify({...r,cues:r.cues.length},null,2));
} finally {await browser.close();}
