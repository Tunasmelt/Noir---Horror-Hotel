// Mix the material cues against the slowed review timeline. Signed 16-bit PCM.
import { synth } from "../src/engine/ambience.js";
import { sample } from "../src/engine/sound.js";
const rate = 24000,
  track = new Float32Array((rate * 210) / 20);
const ctx = {
  sampleRate: rate,
  createBuffer(_, len) {
    const a = new Float32Array(len);
    return { getChannelData: () => a };
  },
};
function cue(id, time, volume, stretch = 1) {
  const data = [
    "alarm",
    "winder",
    "slide",
    "bell",
    "carpet",
    "tile",
    "wood",
  ].includes(id)
    ? sample(ctx, id).getChannelData(0)
    : synth(id, rate);
  for (let i = 0; i < data.length * stretch; i++) {
    const j = Math.floor(time * rate) + i;
    if (j >= 0 && j < track.length)
      track[j] += data[Math.floor(i / stretch)] * volume;
  }
}
for (let i = 0; i < 6; i++) cue("breath", i * 2.6, 0.1);
for (const [i, surface] of [
  "wood",
  "carpet",
  "wood",
  "wood",
  "wood",
  "tile",
  "wood",
].entries()) {
  for (const beat of i === 0 || i === 6 ? [2, 9, 16, 23] : [7, 23])
    cue(surface, (i * 30 + beat) / 20, 0.34, 1.06);
}
cue("score", 0.02, 0.15);
const pcm = Buffer.alloc(track.length * 2);
for (let i = 0; i < track.length; i++)
  pcm.writeInt16LE(
    Math.round(
      32000 *
        Math.tanh(1.5 * track[i]) *
        Math.min(1, i / 1200, (track.length - i) / 4200),
    ),
    i * 2,
  );
process.stdout.write(pcm);
