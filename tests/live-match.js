// Plays one full round with six scripted seats against a running deployment.
// NOIR_URL=https://... NOIR_ACCESS_KEY=... npm run test:live
// This checks transport and match lifecycle. It is not a human playtest.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import WebSocket from "ws";
import { completedRound } from "../src/roundDebrief.js";

const url = new URL(process.env.NOIR_URL || "http://127.0.0.1:3000");
const loopback = ["127.0.0.1", "localhost"].includes(url.hostname);
assert.ok(url.protocol === "https:" || loopback, "NOIR_URL must use HTTPS");
const origin = url.origin, key = process.env.NOIR_ACCESS_KEY;
// Seconds into the round at which one seat drops and rejoins.
const dropAt = Number(process.env.LIVE_DROP_AT || 300);
assert.ok(Number.isFinite(dropAt) && dropAt > 0, "LIVE_DROP_AT must be positive seconds");
const minimumSpeed = 95; // percent of real time

const began = performance.now();
const log = (...parts) => console.log(((performance.now() - began) / 1000).toFixed(0) + "s |", ...parts);
const quantile = (values, q) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? +sorted[Math.floor((sorted.length - 1) * q)].toFixed(1) : null;
};
async function wait(check, stage, ms = 20000) {
  const deadline = performance.now() + ms;
  while (!check()) {
    assert.ok(performance.now() < deadline, "Timed out: " + stage);
    await sleep(20);
  }
}
async function health() {
  // A sleeping free instance can take a while to answer the first request.
  const deadline = performance.now() + 120000;
  for (;;) {
    try {
      const response = await fetch(origin + "/health", { signal: AbortSignal.timeout(60000) });
      if (response.ok) return;
    } catch {}
    assert.ok(performance.now() < deadline, "The deployment did not become healthy");
    await sleep(3000);
  }
}
async function login() {
  const response = await fetch(origin + "/access/login", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ key }),
  });
  assert.equal(response.status, 204, "Sign-in was refused");
  return response.headers.get("set-cookie").split(";")[0];
}

const room = [...randomBytes(6)].map((b) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[b % 32]).join("");
const seats = [], lost = [], gaps = [], acks = [];
let finished = false, measuring = false;
async function connect(index, cookie, query = "", token) {
  const socket = new WebSocket(origin.replace(/^http/, "ws") + "/room/" + room + query,
    token ? ["resume." + token] : [], { headers: { origin, ...(cookie && { cookie }) }, handshakeTimeout: 20000 });
  Object.assign(socket, { cookie, planned: false });
  socket.on("message", (data) => {
    const now = performance.now();
    socket.state = JSON.parse(data);
    if (measuring && socket.previous) gaps.push(now - socket.previous);
    socket.previous = now;
    if (socket.sentAt && socket.state.ack >= socket.sentSeq) {
      acks.push(now - socket.sentAt);
      socket.sentAt = 0;
    }
  });
  socket.on("close", (code) => {
    if (!finished && !socket.planned) lost.push({ player: index, code });
  });
  socket.on("error", () => {});
  await Promise.race([once(socket, "open"),
    once(socket, "close").then(([code]) => { throw Error("Player " + index + " could not connect: " + code); })]);
  return socket;
}

try {
  await health();
  const access = await (await fetch(origin + "/access/status")).json().catch(() => ({ enabled: true }));
  if (access.enabled) assert.ok(key, "Set NOIR_ACCESS_KEY for this deployment");
  for (let i = 0; i < 6; i++)
    seats.push(await connect(i, access.enabled ? await login() : null, i ? "" : "?create=1"));
  await wait(() => seats.every((s) => s.state?.count === 6), "six seats");
  seats[0].send('{"start":true}');
  await wait(() => seats.every((s) => s.state?.s?.players.length === 6 && !s.state.s.end), "round start");
  const startClock = seats[0].state.s.time, startWall = performance.now();
  const hunter = seats[0].state.s.players[0].id;
  let seq = 1, pausedMs = 0, dropped = false, reported = startWall;
  measuring = true;
  log("round started with", Math.round(startClock), "seconds on the clock");

  while (!seats[0].state.s.end) {
    assert.equal(lost.length, 0, "Unexpected disconnect " + JSON.stringify(lost));
    const now = performance.now(), clock = seats[0].state.s.time;
    assert.ok(now - startWall - pausedMs < (startClock * 1.2 + 30) * 1000, "The round ran far past its clock");
    if (!dropped && startClock - clock >= dropAt) {
      dropped = true;
      const old = seats[3], { id, token } = old.state;
      old.planned = true;
      measuring = false;
      old.terminate();
      await wait(() => seats[0].state.paused, "pause after a drop");
      const resumed = await connect(3, old.cookie, "", token);
      await wait(() => resumed.state?.s && !resumed.state.paused, "resume");
      assert.equal(resumed.state.id, id, "The rejoined player lost their seat");
      seats[3] = resumed;
      for (const s of seats) s.previous = s.sentAt = 0;
      const took = performance.now() - now;
      pausedMs += took;
      measuring = true;
      log("one player dropped and resumed the same seat in", (took / 1000).toFixed(1), "seconds (limit 15)");
    }
    seats.forEach((s, i) => {
      if (s.readyState !== 1) return;
      const phase = (seq + i * 17) % 160;
      s.send(JSON.stringify({
        x: phase < 80 ? 0 : phase < 120 ? 1 : -1, z: phase < 40 ? 1 : phase < 80 ? -1 : 0,
        yaw: +((seq * 0.02 + i) % 6.2 - 3.1).toFixed(3), pitch: 0,
        run: phase % 80 < 25, light: (Math.floor(seq / 200) + i) % 2 === 0, seq,
      }));
      if (!s.sentAt) { s.sentAt = performance.now(); s.sentSeq = seq; }
    });
    seq++;
    if (now - reported >= 60000) {
      reported = now;
      log("clock", Math.round(clock), "| update gap p95", quantile(gaps, 0.95), "ms | input response p50", quantile(acks, 0.5), "ms");
    }
    await sleep(50);
  }
  measuring = false;
  const wall = (performance.now() - startWall - pausedMs) / 1000;
  await wait(() => seats.every((s) => s.state.s.end), "every player sees the result");
  const final = seats[0].state.s, speed = 100 * (startClock - final.time) / wall;
  assert.equal(final.end, "The Silencer wins");
  assert.equal(final.time, 0);
  assert.ok(dropped, "The reconnect step did not run");
  const debriefs = seats.map((s) => completedRound(s.state.s, s.state.id));
  assert.ok(debriefs[0]);
  for (const debrief of debriefs) assert.deepEqual(debrief, debriefs[0]);
  log("round ended:", final.end);

  seats[0].send('{"start":true}');
  await wait(() => seats.every((s) => s.state.s && !s.state.s.end), "rematch");
  assert.notEqual(seats[0].state.s.players[0].id, hunter, "The Silencer role did not rotate");
  assert.equal(lost.length, 0, "Unexpected disconnect " + JSON.stringify(lost));
  log("rematch started with a new Silencer");
  console.log(JSON.stringify({
    players: 6, roundSeconds: +wall.toFixed(1), clockSpeedPercent: +speed.toFixed(2),
    updateGapMs: { p50: quantile(gaps, 0.5), p95: quantile(gaps, 0.95), p99: quantile(gaps, 0.99), max: quantile(gaps, 1) },
    inputResponseMs: { p50: quantile(acks, 0.5), p95: quantile(acks, 0.95), max: quantile(acks, 1) },
  }, null, 2));
  assert.ok(speed >= minimumSpeed, "The match clock ran at " + speed.toFixed(1) + "% of real time");
  console.log("PASS | full match, reconnect, shared result and rematch");
} catch (error) {
  console.error("FAIL |", error.message);
  process.exitCode = 1;
} finally {
  finished = true;
  // 4004 is the client's deliberate Leave, so no seat stays reserved.
  for (const s of seats) s.close(4004);
  await sleep(500);
  for (const s of seats) s.terminate();
}
