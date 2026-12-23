import {createMixer} from "./mixer.js";
import {settings,change,subscribe} from "../settings.js";
import { sounds } from "./noises.js";
import { footfalls } from "./footAudio.js";
import { shoeProfiles, shoeKey, shoeSample } from "./footSamples.js";
export { floorAt } from "../../shared/floor.js";
export { footfalls, stepMix } from "./footAudio.js";
import { bellMix } from "../../shared/bell.js";
import { ambience } from "./ambience.js";
import { place } from "../../shared/world.js";

// Step pitch, decay and texture vary with the floor finish.
const finishes = {
  switch: [1040,.125,.6],
  hood: [96, 0.48, 0.5],
  spin: [66, 0.48, 0.5],
  handset: [276, 0.27, 0.68],
  relay: [152, 0.33, 0.71],
  carrier: [850, 0.67, 0.2],
  chime: [680, 0.84, 0.05],
  dial: [425, 0.44, 0.11],
  rustle: [0, 0.55, 1],
  jingle: [1740, 0.83, 0],
  alarm: [1580, 1.6, 0],
  slide: [101, 0.49, 0.62],
  winder: [456, 0.33, 0.61],
  bell: [1220, 1.5, 0],
  carpet: [96, 0.16, 0.21],
  wood: [149, 0.21, 0.43],
  tile: [225, 0.17, 0.65],
  stone: [119, 0.24, 0.76],
  metal: [286, 0.28, 0.54],
};
// Short deterministic Foley doubles as a fallback for the local WAV cues.
export function sample(ctx, finish, kind = "step", variant = 0) {
  if (shoeProfiles[finish]) return shoeSample(ctx, finish, kind, variant);
  const [hz, duration, grit] = finishes[finish] || [0, 3, 1];
  const clip = ctx.createBuffer(
    1,
    Math.ceil(duration * ctx.sampleRate),
    ctx.sampleRate,
  );
  const data = clip.getChannelData(0);
  let seed = 381,
    soft = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    soft = 0.71 * soft + 0.29 * noise;
    if(finish==="switch"){
      // Two stops inside the flashlight barrel, spring then detent.
      const stop=u=>u<0?0:Math.min(1, u*2400)*Math.exp(-u*80)*
        (.36*noise+.21*Math.sin(6.283*1040*u)+.27*Math.sin(6.283*390*u));
      data[i]=.76*stop(t)+stop(t-.029);
      continue;
    }
    if (finish === "spin" || finish === "hood") {
      const wave = Math.sin(2 * Math.PI * hz * t);
      data[i] =
        Math.min(1, t * 55, (duration - t) * 35) *
        (finish === "hood"
          ? 0.28 * wave + 0.53 * soft
          : (0.51 * wave + 0.31 * noise) * Math.exp(-10 * (t % 0.25)) +
            0.13 * wave);
      continue;
    }
    if (finish === "rustle" || finish === "jingle") {
      const tap = t % 0.088;
      const r =
        finish === "rustle"
          ? (noise - soft) * (0.3 + 0.35 * Math.cos(42 * t))
          : (0.41 * Math.sin(6.283 * hz * t) +
              0.28 * Math.sin(6.283 * 2220 * tap)) *
            Math.exp(-28 * tap);
      data[i] =
        r *
        Math.min(1, t * 210) *
        Math.exp(-4 * t) *
        Math.min(1, (duration - t) * 22);
      continue;
    }
    if (finish === "alarm") {
      const u = t % 0.164;
      data[i] =
        Math.min(1, u * 1520) *
        Math.exp(-13 * u) *
        Math.min(1, (duration - t) * 10) *
        (0.43 * Math.sin(2 * Math.PI * hz * u) +
          0.23 * Math.sin(2 * Math.PI * 2301 * u) +
          0.12 * noise * Math.exp(-90 * u));
      continue;
    }
    if (finish === "relay" || finish === "handset") {
      const d = finish === "relay" ? 0.089 : 0.048;
      const impact = (t) =>
        t < 0
          ? 0
          : Math.exp(-t * 31) *
            (0.38 * Math.sin(6.283 * hz * t) +
              0.28 * soft +
              0.26 * Math.sin(6.283 * hz * 2.17 * t) +
              0.28 * noise * Math.exp(-t * 122));
      data[i] = 0.72 * (impact(t) + 0.67 * impact(t - d));
      continue;
    }
    if (finish === "dial" || finish === "carrier" || finish === "chime") {
      const tone = (f) => Math.sin(6.283 * t * f);
      const envelope = Math.min(1, 90 * t, (duration - t) * 18);
      data[i] =
        envelope *
        (finish === "dial"
          ? 0.16 * (tone(350) + tone(440)) + 0.08 * soft
          : finish === "chime"
            ? Math.exp(-5 * t) * (0.37 * tone(hz) + 0.17 * tone(hz * 2.031)) +
              0.13 * soft * Math.exp(-55 * t)
            : t < 0.34
              ? 0.24 * tone(t < 0.16 ? hz : hz * 1.5) + 0.09 * soft
              : 0.18 * noise * Math.exp(-8 * (t - 0.34)));
      continue;
    }
    if (finish === "slide" || finish === "winder") {
      const slide = finish === "slide";
      const tap = slide ? Math.abs(t - 0.387) : t % 0.077;
      data[i] =
        Math.min(1, 650 * t) *
        Math.min(1, (duration - t) * 19) *
        (0.32 * soft * Math.sin((Math.PI * t) / duration) +
          0.24 *
            Math.sin(6.283 * hz * t + 2 * Math.sin(t * 45)) *
            Math.sin((Math.PI * t) / duration) +
          0.29 * noise * Math.exp(-98 * tap));
      continue;
    }
    if (finish === "bell") {
      const wave = (f) => Math.sin(2 * Math.PI * t * f);
      data[i] =
        Math.min(1, t * 1200) *
        (0.43 * wave(hz) * Math.exp(-3.6 * t) +
          0.21 * wave(1231) * Math.exp(-4 * t) +
          0.15 * wave(2845) * Math.exp(-6 * t) +
          0.08 * noise * Math.exp(-190 * t));
      continue;
    }
    const tone = Math.sin(
      2 * Math.PI * (hz * t + 1.6 * (1 - Math.exp(-22 * t))),
    );
    const heel = Math.exp((-t * 6) / duration) * Math.min(1, t * 650);
    const toe = t > 0.065 ? Math.exp(-(t - 0.065) * 42) : 0;
    data[i] = hz
      ? heel * (0.54 * tone + grit * (0.34 * noise + soft)) + 0.32 * toe * soft
      : soft;
  }
  return clip;
}
// Live and offline review share the exact same one-shot WebAudio graph.
export function playCue(ctx,master,clip,{pan,volume,cutoff,rate=1},at=ctx.currentTime) {
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),
    gain=ctx.createGain(),stereo=ctx.createStereoPanner();
  src.buffer=clip;
  src.playbackRate.value=rate;
  filter.frequency.value=cutoff;
  gain.gain.value=volume;
  stereo.pan.value=pan;
  src.connect(filter).connect(gain).connect(stereo).connect(master);
  src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();stereo.disconnect();};
  src.start(at);
}

export function sound() {
  let ctx,
    mood,
    mixer,
    rain,
    hum,
    enabled = !settings().muted,
    previousLight,
    lastBell;
  const eventsInRoom = sounds(),
    steps = footfalls(),
    clips = new Map();
  // Keep the fallback audible until the local pack has actually decoded.
  async function load(name, apply){
    try {
      const response=await fetch("/audio/"+name+".wav",{signal:events.signal});
      if(!response.ok) return;
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
      if(!events.signal.aborted && ctx.state!=="closed") apply(buffer);
    } catch { /* A cancelled load or unsupported decoder keeps the synth. */ }
  }
  function unlock() {
    if (!enabled || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      mixer=createMixer(ctx,settings());
      mood = ambience(ctx, mixer.channels.effects, mixer.channels, clips);
      for (const f of Object.keys(finishes)) {
        if (shoeProfiles[f]) {
          for (const [kind, count] of [["step",3],["landing",2]])
            for (let variant=0;variant<count;variant++)
              clips.set(shoeKey(f,kind,variant),sample(ctx,f,kind,variant));
          clips.set(f,clips.get(shoeKey(f)));
        } else clips.set(f,sample(ctx,f));
      }
      const air = ctx.createBufferSource(),
        low = ctx.createBiquadFilter();
      air.buffer = sample(ctx, "air");
      air.loop = true;
      low.frequency.value = 2100;
      rain = ctx.createGain();
      rain.gain.value = 0;
      const dry=ctx.createGain();
      air.connect(low).connect(dry).connect(rain).connect(mixer.channels.ambience);
      air.start();
      for(const name of ["paper","bell"]) load(name,buf=>clips.set(name,buf));
      load("rain",buf=>{
        const wet=ctx.createGain(), loop=ctx.createBufferSource();
        loop.buffer=buf;
        loop.loop=true;
        wet.gain.value=0;
        loop.connect(wet).connect(rain);
        loop.start();
        dry.gain.setTargetAtTime(0,ctx.currentTime,.08);
        wet.gain.setTargetAtTime(1,ctx.currentTime,.08);
        air.stop(ctx.currentTime+.6);
      });
      const motor = ctx.createOscillator();
      motor.frequency.value = 55;
      hum = ctx.createGain();
      hum.gain.value = 0;
      motor.connect(hum).connect(mixer.channels.ambience);
      motor.start();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  function play({ pan, volume, cutoff, finish, kind, variant, rate }, side) {
    if (!enabled || !ctx || ctx.state !== "running") return;
    const clip = clips.get(kind ? shoeKey(finish,kind,variant) : finish);
    if (clip) playCue(ctx,kind ? mixer.channels.steps : mixer.channels.effects,clip,{ pan,volume,cutoff,rate:rate ?? (finish === "bell" ? 1 : side ? .96 : 1.04) });
  }
  const unsubscribe=subscribe((prefs,old)=>{
    enabled=!prefs.muted;
    if(enabled && old.muted) unlock();
    mixer?.apply(prefs);
  });
  const events = new AbortController();
  for (const key of ["pointerdown", "keydown"])
    window.addEventListener(key, unlock, { signal: events.signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      steps.reset();
      if (document.hidden) ctx?.suspend().catch(() => {});
      else unlock();
    },
    { signal: events.signal },
  );
  unlock();
  return {
    resetSteps: steps.reset,
    setEnabled(on) {
      change({muted:!on});
    },
    async output(id){
      unlock();
      if(!ctx?.setSinkId)throw Error("Audio output unavailable");
      await ctx.setSinkId(id);
    },
    preview(){
      unlock();
      if(!enabled || !ctx)return;
      playCue(ctx,mixer.channels.effects,clips.get("bell"),{pan:0,volume:.38,cutoff:6500});
    },
    update(s, p, yaw) {
      if (s.bell && s.bell.seq !== lastBell) {
        const mix = bellMix(s, p, yaw);
        if (mix) play(mix, 0);
      }
      lastBell = s.bell?.seq;
      eventsInRoom(s, p, yaw, play);
      steps(s, p, yaw, play);
      if (
        previousLight != null &&
        p.light !== previousLight &&
        p.hidden == null &&
        !p.camera
      )
        play({ pan: 0.34, volume: 0.12, cutoff: 4700, finish: "switch" }, 0);
      previousLight = p.light;
      if (!ctx || !enabled || ctx.state !== "running") return;
      mood(s, p);
      const room = place(p);
      rain.gain.setTargetAtTime(
        ["Rooftop", "Courtyard"].includes(room) ? 0.155 : 0.018,
        ctx.currentTime,
        0.27,
      );
      hum.gain.setTargetAtTime(
        s.dark > 0 ? 0 : room === "Basement" ? 0.043 : 0.006,
        ctx.currentTime,
        0.18,
      );
    },
    dispose() {
      unsubscribe();
      events.abort();
      ctx?.close().catch(() => {});
    },
  };
}
