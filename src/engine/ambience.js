import { sameLevel } from "../../shared/levels.js";
import { aperture } from "./acoustics.js";
import { dist, place } from "../../shared/world.js";
const clamp = (n) => Math.min(1, Math.max(0, n));
export function mixTargets(s, p) {
  const hunter = s.players.find((q) => q.hunter && !q.out);
  const silent = !!(s.end || p.caught || p.out || p.camera || s.trial?.result);
  const d =
    hunter && sameLevel(hunter, p) && !p.hunter && !silent
      ? dist(hunter, p)
      : Infinity;
  const near = clamp((13 - d) / 10);
  const path = near > 0 ? aperture(s, p, hunter) : null;
  const open = path?.open ?? 0;
  const threat = near * (0.33 + 0.67 * open);
  // Acceleration and stamina debt are already shared by the pose and the
  // rules. Avoid a full gasp on the very first frame of the Shift key.
  const debt = clamp(1 - (p.energy ?? 100) / 100);
  const drive = p.motion === "Sprint" && !p.tired
    ? clamp(Number.isFinite(p.boost) ? p.boost : 1) : 0;
  const stress = clamp(Math.max(p.tired ? .72 : 0, debt * .92 + drive * .42) +
    (p.injured ? .35 : 0));
  const chase =
    !silent &&
    path?.direct &&
    p.hidden == null &&
    d < 10 &&
    (hunter?.motion === "Sprint" || p.motion === "Sprint" || d < 4);
  return {
    breath: silent
      ? 0
      : (0.025 + stress * 0.28) * (p.hidden != null || p.cover ? 0.25 : 1),
    pace: 1 + stress * 0.86,
    pulse: threat * 0.37,
    bpm: 64 + Math.round(threat * 81),
    score: chase ? 0.155 * near * open : 0,
    room: place(p),
  };
}
const tau = Math.PI * 2;
const decay = (t, f, k) =>
  t < 0 ? 0 : Math.sin(tau * t * f) * Math.exp(-k * t) * Math.min(1, t * 140);
export const lengths = {
  breath: 2.86,
  pulse: 1,
  score: 8,
  drip: 3.9,
  clock: 2,
  wind: 5,
  paper: 0.34,
  latch: 0.24,
};
export function synth(id, rate = 24000) {
  const data = new Float32Array(Math.ceil(lengths[id] * rate));
  let seed = 122,
    slow = 0,
    fast = 0;
  const notes = [
    55, 82.41, 58.27, 82.41, 55, 87.31, 58.27, 73.42, 55, 82.41, 55, 116.54,
    51.91, 77.78, 58.27, 65.41,
  ];
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = seed / 2147483648 - 1;
    slow += 0.065 * (n - slow);
    fast += 0.38 * (n - fast);
    let value;
    if (id === "breath") {
      const envelope = (a, b) =>
        Math.sin(Math.PI * clamp((t - a) / (b - a))) ** 2;
      value =
        (fast - slow) *
          (0.64 * envelope(0.04, 1.05) + 0.42 * envelope(1.14, 2.59)) +
        slow * envelope(1.14, 2.59);
    } else if (id === "pulse") {
      value =
        0.95 * decay(t, 59, 21) +
        0.39 * decay(t, 101, 33) +
        0.58 * decay(t - 0.164, 73, 24);
    } else if (id === "score") {
      const f = notes[Math.floor(t * 2) % 16],
        q = t % 0.5;
      value =
        0.47 * decay(q, f, 6) +
        0.22 * decay(q, f * 2, 10) +
        0.12 * decay(q - 0.252, f * 3, 18) +
        0.11 * Math.sin(tau * 110 * t) +
        0.08 * Math.sin(tau * 116.5 * t) * Math.sin((Math.PI * t) / 2) ** 2;
    } else if (id === "drip") {
      value =
        0.6 * decay(t, 857, 22) +
        0.27 * decay(t - 0.13, 1264, 15) +
        0.24 * decay(t - 0.37, 788, 10);
    } else if (id === "clock") {
      value =
        decay(t, 995, 130) +
        0.64 * decay(t - 1, 713, 136) +
        fast * Math.exp(-80 * (t % 1));
    } else if (id === "wind")
      value = slow * (0.65 + 0.25 * Math.sin(tau * t * 0.4));
    else if (id === "paper")
      value = fast * (0.34 + 0.38 * Math.sin(51 * t) ** 2);
    else
      value =
        0.42 * decay(t, 340, 42) +
        0.44 * decay(t - 0.096, 182, 36) +
        fast * Math.exp(-t * 32);
    data[i] = value * Math.min(1, t * 400, (lengths[id] - t) * 40);
  }
  return data;
}
export function ambience(ctx, master, channels, clips) {
  const loops = {},
    buffers = {};
  for (const key of Object.keys(lengths)) {
    const data = synth(key);
    const clip = ctx.createBuffer(1, data.length, 24000);
    clip.copyToChannel(data, 0);
    buffers[key] = clip;
    if (key === "latch" || key === "paper") continue;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.loop = true;
    source.buffer = clip;
    gain.gain.value = 0;
    const group=key==="score"?"music":key==="pulse"||key==="breath"?"body":"ambience";
    source.connect(gain).connect(channels?.[group] || master);
    source.start();
    loops[key] = { source, gain };
  }
  let last,
    stamp = -1;
  return (s, p) => {
    const at = ctx.currentTime;
    if (at - stamp < 0.035) return;
    stamp = at;
    const m = mixTargets(s, p);
    const room = m.room;
    const levels = {
      ...m,
      drip: ["Basement", "Kitchen"].includes(room) ? 0.064 : 0,
      wind: ["Courtyard", "Rooftop"].includes(room) ? 0.26 : 0,
      clock: ["Room 101", "Gallery corridor"].includes(room) ? 0.043 : 0,
    };
    for (const [key, { source, gain }] of Object.entries(loops)) {
      const amount = levels[key];
      gain.gain.setTargetAtTime(
        amount,
        at,
        key === "breath" ? (amount > gain.gain.value ? 0.16 : 0.58) :
          amount > gain.gain.value ? 0.095 : 0.43,
      );
      if (key === "breath" || key === "pulse")
        source.playbackRate.setTargetAtTime(
          key === "pulse" ? m.bpm / 60 : m.pace,
          at,
          0.18,
        );
    }
    const g = p.gesture;
    const event = g?.collected ? (g.cell ? "latch" : "paper") : null;
    if (event && event !== last) {
      const src = ctx.createBufferSource(),
        gain = ctx.createGain();
      gain.gain.value = 0.3;
      src.buffer = clips?.get(event) ?? buffers[event];
      src.connect(gain).connect(master);
      src.start();
      src.onended = () => {
        src.disconnect();
        gain.disconnect();
      };
    }
    last = event;
  };
}
