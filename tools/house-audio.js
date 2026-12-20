// Mix the material cues against the slowed review timeline. Signed 16-bit PCM.
import { synth } from "../src/engine/ambience.js";
import { sample } from "../src/engine/sound.js";
const rate = 24000,
  track = new Float32Array((rate * 244) / 20);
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
    "relay",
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
for (const frame of [67, 120]) cue("relay", frame / 20, 0.6);
cue("slide", 79 / 20, 0.5, 1.5);
cue("relay", 102 / 20, 0.55);
for (const frame of [
  4, 16, 28, 166, 170, 175, 179, 185, 189, 195, 199, 205, 209, 216, 224, 232,
  240,
])
  cue("wood", frame / 20, 0.3, 1.03);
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
