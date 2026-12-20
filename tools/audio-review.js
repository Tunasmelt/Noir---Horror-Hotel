// Mix the material cues against the slowed review timeline. Signed 16-bit PCM.
import { synth } from "../src/engine/ambience.js";
import { sample } from "../src/engine/sound.js";
const rate = 24000,
  track = new Float32Array(rate * 12.5);
const ctx = {
  sampleRate: rate,
  createBuffer(_, len) {
    const a = new Float32Array(len);
    return { getChannelData: () => a };
  },
};
function cue(id, time, volume, stretch = 1) {
  const data = ["alarm", "winder", "slide", "bell", "carpet"].includes(id)
    ? sample(ctx, id).getChannelData(0)
    : synth(id, rate);
  for (let i = 0; i < data.length * stretch; i++) {
    const j = Math.floor(time * rate) + i;
    if (j >= 0 && j < track.length)
      track[j] += data[Math.floor(i / stretch)] * volume;
  }
}
for (let i = 0; i < 5; i++) cue("breath", i * 2.6, 0.09);
cue("clock", 0.06, 0.14);
cue("winder", 0.67, 0.52);
cue("slide", 0.9, 0.31, 1.25);
cue("slide", 2.32, 0.42, 1.36);
cue("paper", 2.74, 0.27);
cue("slide", 3.61, 0.45);
cue("slide", 4.44, 0.34);
cue("paper", 4.89, 0.52);
cue("paper", 5.35, 0.32);
cue("latch", 7.22, 0.41);
cue("latch", 8.99, 0.33);
cue("slide", 9.97, 0.41);
cue("winder", 11.4, 0.48);
cue("alarm", 12.0, 0.34);
cue("score", 3.23, 0.17);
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
