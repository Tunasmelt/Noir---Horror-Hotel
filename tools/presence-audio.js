// Mix the material cues against the slowed review timeline. Signed 16-bit PCM.
import { synth } from "../src/engine/ambience.js";
import { sample } from "../src/engine/sound.js";
const rate = 24000,
  track = new Float32Array(rate * 9.25);
const ctx = {
  sampleRate: rate,
  createBuffer(_, len) {
    const a = new Float32Array(len);
    return { getChannelData: () => a };
  },
};
function cue(id, time, volume, stretch = 1) {
  const data = [
    "rustle",
    "jingle",
    "alarm",
    "winder",
    "slide",
    "bell",
    "carpet",
  ].includes(id)
    ? sample(ctx, id).getChannelData(0)
    : synth(id, rate);
  for (let i = 0; i < data.length * stretch; i++) {
    const j = Math.floor(time * rate) + i;
    if (j >= 0 && j < track.length)
      track[j] += data[Math.floor(i / stretch)] * volume;
  }
}
for (let i = 0; i < 4; i++) cue("breath", i * 2.6, 0.09);
cue("score", 0, 0.14);
for (const t of [0.55, 0.96, 1.37, 1.79, 3.31, 4.04, 4.76, 5.22, 5.69, 6.15])
  cue("carpet", t, 0.44);
cue("rustle", 3.55, 0.66);
cue("rustle", 5.92, 0.63);
cue("latch", 7.17, 0.32);
cue("jingle", 8.06, 0.6);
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
