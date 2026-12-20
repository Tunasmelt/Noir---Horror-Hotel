import { sameLevel } from "../../shared/levels.js";
import { sounds } from "./noises.js";
import { footSurface, footing } from "../../shared/floor.js";
export { floorAt } from "../../shared/floor.js";
import { bellMix } from "../../shared/bell.js";
import { ambience } from "./ambience.js";
import { aperture } from "./acoustics.js";
import { place, dist } from "../../shared/world.js";

// Step pitch, decay and texture vary with the floor finish.
const finishes = {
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
export function stepMix(s, ear, q, yaw) {
  if (q.hidden != null || q.caught || q.out || q.camera || q.vault) return;
  const distance = dist(ear, q);
  if (!sameLevel(ear, q) || distance > 15) return;
  const local = ear.id === q.id;
  const volume = {
    Sprint: 0.64,
    Walk: 0.4,
    Sneak: 0.11,
    Limp: 0.32,
    Crawl: 0.081,
  }[q.motion];
  if (!volume) return;
  const open = local ? 1 : aperture(s, ear, q).open;
  const finish = footSurface(q);
  const pan = local
    ? 0
    : ((q.x - ear.x) * Math.cos(yaw) - (q.z - ear.z) * Math.sin(yaw)) /
      Math.max(distance, 1);
  return {
    pan: Math.max(-1, Math.min(pan, 1)),
    volume:
      volume *
      footing[finish].gain *
      (local ? 0.72 : (0.28 + 0.72 * open) / (1 + 0.093 * distance ** 2)),
    cutoff: 550 + 5650 * open ** 2,
    finish,
  };
}
export function footfalls() {
  const last = new Map(),
    landed = new Map();
  return (s, ear, yaw, play) => {
    for (const p of s.players) {
      const previous = landed.get(p.id);
      landed.set(p.id, p.landings || 0);
      if (previous != null && p.landings > previous) {
        const mix = stepMix(s, ear, { ...p, motion: "Sprint" }, yaw);
        if (mix) play({ ...mix, cutoff: mix.cutoff * 0.62 }, 1);
        last.set(p.id, Math.floor(p.stride || 0));
        continue;
      }
      const step = Math.floor(p.stride || 0),
        prev = last.get(p.id);
      last.set(p.id, step);
      if (prev == null || step <= prev) continue;
      const mix = stepMix(s, ear, p, yaw);
      if (mix) play(mix, step % 2);
    }
  };
}
// Render short, seeded samples once per context. No network audio requests.
export function sample(ctx, finish) {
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
export function sound() {
  let ctx,
    mood,
    master,
    rain,
    hum,
    enabled = true,
    previousLight,
    lastBell;
  const eventsInRoom = sounds(),
    steps = footfalls(),
    clips = new Map();
  function unlock() {
    if (!enabled || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.72;
      master.connect(ctx.destination);
      mood = ambience(ctx, master);
      for (const f of Object.keys(finishes)) clips.set(f, sample(ctx, f));
      const air = ctx.createBufferSource(),
        low = ctx.createBiquadFilter();
      air.buffer = sample(ctx, "air");
      air.loop = true;
      low.frequency.value = 2100;
      rain = ctx.createGain();
      rain.gain.value = 0;
      air.connect(low).connect(rain).connect(master);
      air.start();
      const motor = ctx.createOscillator();
      motor.frequency.value = 55;
      hum = ctx.createGain();
      hum.gain.value = 0;
      motor.connect(hum).connect(master);
      motor.start();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  function play({ pan, volume, cutoff, finish }, side) {
    if (!enabled || !ctx || ctx.state !== "running") return;
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    src.buffer = clips.get(finish);
    src.playbackRate.value = finish === "bell" ? 1 : side ? 0.96 : 1.04;
    filter.frequency.value = cutoff;
    gain.gain.value = volume;
    stereo.pan.value = pan;
    src.connect(filter).connect(gain).connect(stereo).connect(master);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
      stereo.disconnect();
    };
    src.start();
  }
  const events = new AbortController();
  for (const key of ["pointerdown", "keydown"])
    window.addEventListener(key, unlock, { signal: events.signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) ctx?.suspend().catch(() => {});
      else unlock();
    },
    { signal: events.signal },
  );
  unlock();
  return {
    setEnabled(on) {
      enabled = on;
      if (on) unlock();
      if (ctx)
        master.gain.setTargetAtTime(on ? 0.72 : 0, ctx.currentTime, 0.018);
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
        play({ pan: 0.34, volume: 0.12, cutoff: 4700, finish: "metal" }, 0);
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
      events.abort();
      ctx?.close().catch(() => {});
    },
  };
}
