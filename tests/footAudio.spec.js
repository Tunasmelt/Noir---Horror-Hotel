import { test, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

// Observe native audio node starts from real game input. No fake audio or
// microphone access and no production test hooks. Chromium may mute output.
async function instrument(page) {
  await page.addInitScript(()=>{
    const edges=new WeakMap(),connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
    AudioNode.prototype.connect=function(target,...args){edges.set(this,target);return connect.call(this,target,...args);};
    window.noirAudio=[];
    AudioBufferSourceNode.prototype.start=function(...args){
      const filter=edges.get(this),gain=edges.get(filter),stereo=edges.get(gain);
      if(!this.loop && this.buffer && stereo instanceof StereoPannerNode && filter instanceof BiquadFilterNode) {
        window.noirAudio.push({duration:this.buffer.duration,rate:this.playbackRate.value,
          pan:stereo.pan.value,gain:gain.gain.value,cutoff:filter.frequency.value,time:this.context.currentTime});
      }
      return start.apply(this,args);
    };
  });
}
const events=page=>page.evaluate(()=>window.noirAudio);
const clip=(rows,duration)=>rows.filter(r=>Math.abs(r.duration-duration)<.001 && Math.abs(r.pan)<.2);
const feet=rows=>rows.filter(r=>Math.abs(Math.abs(r.pan)-.115)<.017);
async function jump(page,label) {await page.getByLabel('Practice location').selectOption({label});}
async function moving(page,keys,check) {
  for(const key of keys)await page.keyboard.down(key);
  try{await check();}finally{for(const key of keys.slice().reverse())await page.keyboard.up(key);}
}
for(const quality of ['lite','full']) {
  test('material foot cues, mute and landing in '+quality,async({page})=>{
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await instrument(page);await page.goto('/?quality='+quality);
    await page.getByText('Solo practice').click();
    await expect(page.locator('aside')).toContainText('Reception');
    await jump(page,'Corridor');
    const count=async d=>clip(await events(page),d).length;
    const capture=async name=>{
      if(process.env.AUDIO_FRAMES){await mkdir(process.env.AUDIO_FRAMES,{recursive:true});await page.screenshot({path:process.env.AUDIO_FRAMES+'/'+quality+'-'+name+'.png'});}
    };
    await moving(page,['w'],async()=>{await expect.poll(()=>count(.16)).toBeGreaterThanOrEqual(2);await capture('carpet');});
    const first=feet(await events(page)).filter(r=>Math.abs(r.duration-.16)<.001);
    expect(first.length).toBeGreaterThanOrEqual(2);
    expect(first[0].pan*first[1].pan).toBeLessThan(0);
    expect(first.every(r=>r.cutoff===6200 && r.gain>0 && r.rate>.88 && r.rate<1.12)).toBeTruthy();
    await jump(page,'Kitchen');
    await moving(page,['w'],async()=>{await expect.poll(()=>count(.17)).toBeGreaterThanOrEqual(1);await capture('tile');});
    await jump(page,'Rooftop');
    await moving(page,['w'],async()=>{await expect.poll(()=>count(.28)).toBeGreaterThanOrEqual(1);await capture('metal');});
    const audible=page.getByLabel('Game audio');
    await jump(page,'Corridor');await audible.click();await expect(audible).toHaveAttribute('aria-pressed','false');
    const beforeMute=(await events(page)).length;
    const energy=async()=>Number(await page.getByRole('meter',{name:'Stamina'}).getAttribute('aria-valuenow'));
    await moving(page,['Shift','w'],async()=>await expect.poll(energy).toBeLessThan(89));
    expect((await events(page)).length).toEqual(beforeMute);
    await expect.poll(energy).toBe(100);await audible.click();await expect(audible).toHaveAttribute('aria-pressed','true');
    // A stationary unmute/jump must not trigger catch-up footsteps.
    await jump(page,'Vault practice');
    const oldLanding=await count(.39);
    await page.keyboard.press('Space');
    await expect.poll(()=>count(.39)).toBe(oldLanding+1);
    await expect.poll(energy).toBe(100);
    expect(await count(.39)).toBe(oldLanding+1);
    await capture('landing');
    if(quality==='lite'){
      await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:393,height:820});
      await jump(page,'Corridor');const old=await count(.16);
      await moving(page,['Shift','w'],async()=>{await expect.poll(()=>count(.16)).toBeGreaterThan(old);await capture('portrait');});
    }
    if(process.env.AUDIO_FRAMES)await writeFile(process.env.AUDIO_FRAMES+'/'+quality+'-events.json',JSON.stringify(await events(page),null,2));
    await page.getByText('Leave',{exact:true}).click();await expect(page.locator('canvas')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
