// Audition the recorded mix values at fixed cue times. No live microphone.
import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const input = JSON.parse(await readFile(process.argv[2], "utf8"));
assert.equal(input.length, 80);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage();
  await page.goto(process.env.NOIR_URL || "http://localhost:3000");
  const samples = await page.evaluate(async (rows) => {
    const { sample } = await import("/src/engine/sound.js");
    const { synth } = await import("/src/engine/ambience.js");
    const ctx = new OfflineAudioContext(2, 76800, 24000);
    const out = ctx.createGain();
    out.gain.value = 0.72;
    out.connect(ctx.destination);
    for (const name of ["pulse", "score"]) {
      const data = synth(name);
      const src = ctx.createBufferSource(),
        gain = ctx.createGain();
      src.buffer = ctx.createBuffer(1, data.length, 24000);
      src.buffer.copyToChannel(data, 0);
      src.loop = true;
      src.connect(gain).connect(out);
      gain.gain.value = 0;
      let previous = 0;
      for (const row of rows) {
        const t = row.i / 25,
          v = row[name];
        gain.gain.setTargetAtTime(v, t, v > previous ? 0.095 : 0.43);
        if (name === "pulse")
          src.playbackRate.setTargetAtTime(
            (64 + Math.round((v / 0.37) * 81)) / 60,
            t,
            0.18,
          );
        previous = v;
      }
      src.start();
    }
    const cues = [6, 15, 24, 31, 38, 44, 51, 58, 65, 72];
    cues.forEach((i, k) => {
      const { volume, pan, cutoff, finish } = rows[i].step;
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain(),
        stereo = ctx.createStereoPanner();
      src.buffer = sample(ctx, finish);
      src.playbackRate.value = k % 2 ? 0.96 : 1.04;
      filter.frequency.value = cutoff;
      gain.gain.value = volume;
      stereo.pan.value = pan;
      src.connect(filter).connect(gain).connect(stereo).connect(out);
      src.start(i / 25);
    });
    out.gain.setValueAtTime(0.72, 3.14);
    out.gain.linearRampToValueAtTime(0, 3.2);
    const rendered = await ctx.startRendering();
    return [0, 1].map((k) => Array.from(rendered.getChannelData(k)));
  }, input);
  const raw = Buffer.alloc(samples[0].length * 4);
  let peak = 0;
  samples.forEach((ch, c) =>
    ch.forEach((v, i) => {
      peak = Math.max(peak, Math.abs(v));
      raw.writeInt16LE(Math.round(v * 32767), i * 4 + c * 2);
    }),
  );
  assert.ok(peak > 0 && peak < 1);
  console.log({ peak });
  await writeFile(process.argv[3], raw);
} finally {
  await browser.close();
}
