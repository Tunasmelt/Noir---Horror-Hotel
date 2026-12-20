// Mix the material cues against the slowed review timeline. Signed 16-bit PCM.
import { synth } from "../src/engine/ambience.js";
import { sample } from "../src/engine/sound.js";
const rate = 24000,
  track = new Float32Array((rate * 245) / 20);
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
cue("carpet", 0.08, 0.24);
cue("latch", 1.71, 0.5);
cue("slide", 3.18, 0.4, 1.36);
cue("paper", 3.66, 0.31);
cue("paper", 4.62, 0.47);
cue("paper", 5.27, 0.23);
cue("paper", 6.38, 0.34);
cue("latch", 8.17, 0.36);
cue("latch", 9.92, 0.24);
cue("winder", 10.32, 0.21);
cue("score", 8.05, 0.11);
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
