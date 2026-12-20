// Mix the material cues against the slowed review timeline. Signed 16-bit PCM.
import { synth } from "../src/engine/ambience.js";
import { sample } from "../src/engine/sound.js";
const rate = 24000,
  track = new Float32Array((rate * 183) / 20);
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
for (const frame of [72, 130]) cue("slide", frame / 20, 0.42);
for (const frame of [5, 16, 34, 45, 53, 93, 103, 116, 150, 157])
  cue("wood", frame / 20, 0.23);
cue("carpet", 8.13, 0.55);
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
