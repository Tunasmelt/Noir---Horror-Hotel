// One browser host and five headless WebSocket clients. Hold the last
// acknowledgement until the host has actually drawn its opening view.
import { chromium } from "playwright";
import WebSocket from "ws";
import { once } from "node:events";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
const dir = process.env.FRAMES || "previews/start",
  bots = [];
await mkdir(dir, { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const base = new URL(process.env.NOIR_URL || "http://localhost:3000");
  base.search = "?quality=lite";
  await page.goto(base.href);
  await page.getByLabel("Record local performance").check();
  await page.getByText("Create private room").click();
  await page.getByText(/1\/6 players/).waitFor();
  const url = new URL("/room/" + new URL(page.url()).hash.slice(1), base);
  url.protocol = base.protocol === "https:" ? "wss:" : "ws:";
  for (let i = 0; i < 5; i++) {
    const bot = new WebSocket(url);
    bots.push(bot);
    bot.on("message", (data) => {
      const state = (bot.state = JSON.parse(data));
      if (i < 4 && state.loading && !bot.sent) {
        bot.sent = true;
        bot.send(JSON.stringify({ ready: state.loading.round }));
      }
    });
    await once(bot, "open");
  }
  await page.getByText(/6\/6 players/).waitFor();
  await page.getByText("Start round").click();
  await page.getByText("Players ready · 5 / 6").waitFor({ timeout: 85000 });
  await page.screenshot({ path: dir + "/waiting.png" });
  const last = bots.at(-1);
  assert.equal(last.state.s.time, 900);
  last.send(JSON.stringify({ ready: last.state.loading.round }));
  await page.getByText("Round starts in 3").waitFor();
  await page.screenshot({ path: dir + "/countdown.png" });
  await page.locator("aside").waitFor({ timeout: 45000 });
  assert.ok(!last.state.loading && last.state.s.time < 900);
  const rig = await page.locator("canvas").getAttribute("data-rig");
  const role = last.state.s.players.find(
    (p) => !bots.some((b) => b.state.id === p.id),
  ).role;
  assert.equal(rig, role);
  await page.screenshot({ path: dir + "/room.png" });
  await page.getByTestId("frame-stats").filter({ hasText: "fps" }).waitFor();
  if (process.env.SUSTAIN === "1") {
    // Keep five peers active and periodically change the projected beams.
    const started = performance.now();
    const before = last.state.s.time;
    let seq = 0;
    const drive = setInterval(() => {
      const t = (performance.now() - started) / 1000;
      seq++;
      for (const [i, bot] of bots.entries()) {
        const peer = bot.state.s.players.find((q) => q.id === bot.state.id);
        const angle = peer.hunter ? Math.PI : 0;
        bot.send(
          JSON.stringify({
            seq,
            x: 0,
            z: 0,
            yaw: angle + Math.sin(t * 0.8 + i) * 0.7,
            pitch: Math.sin(t * 0.24 + i) * 0.33,
            light: Math.floor(t / 5 + i) % 4 !== 0,
            low: Math.floor(t / 7 + i) % 3 === 0,
          }),
        );
      }
    }, 40);
    try {
      for (let i = 1; i <= 3; i++) {
        await new Promise((resolve) => setTimeout(resolve, 30000));
        assert.ok(!last.state.paused && !last.state.s.end);
        console.log(
          JSON.stringify({
            seconds: +((performance.now() - started) / 1000).toFixed(1),
            elapsedGameSeconds: +(before - last.state.s.time).toFixed(1),
            stats: await page.getByTestId("frame-stats").innerText(),
          }),
        );
      }
    } finally {
      clearInterval(drive);
    }
    assert.ok(before - last.state.s.time > 80);
    assert.ok(bots.every((bot) => bot.state.ack > seq - 25));
    await page.screenshot({ path: dir + "/sustained.png" });
  }
  await page.getByText("Leave", { exact: true }).click();
  await page.getByText("View performance report").click();
  await page.getByText(/Input ack p90/).waitFor();
  await page.getByText("Rendering and active time").click();
  await page.screenshot({ path: dir + "/room-report.png" });
  const download = page.waitForEvent("download");
  await page.getByText("Save JSON").click();
  await (await download).saveAs(dir + "/room.json");
  const summary = JSON.parse(await readFile(dir + "/room.json", "utf8"));
  assert.equal(summary.quality, "Lite");
  assert.ok(summary.inputAck.samples > 0);
  assert.equal(summary.seats, 6);
  assert.equal(summary.round.result, "Incomplete");
  assert.equal(summary.round.investigators, 5);
  console.log(
    JSON.stringify({
      rig,
      clients: 6,
      browsers: 1,
      heldTime: 900,
      started: true,
    }),
  );
} finally {
  for (const bot of bots) bot.terminate();
  await browser.close();
}
