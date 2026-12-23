import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { start, resolve } from "../shared/match.js";
import { captureState } from "../shared/partner.js";
import { completedRound, formatElapsed } from "../src/roundDebrief.js";
import { BUILD_VERSION } from "../src/buildVersion.js";

test("debrief exports authoritative anonymous totals for the original seats", () => {
  const s = start(["private-hunter", "guest-secret", "investigator-key"]);
  assert.equal(completedRound(s, "guest-secret"), null);
  captureState(s.players[1], true);
  captureState(s.players[1], false);
  s.players[1].out = s.players[2].out = true;
  s.found = [0, 1, 2]; s.sent = true; s.time = 750.2;
  resolve(s, 0.04);
  const report = completedRound(s, "guest-secret");
  assert.deepEqual(report, {
    schema: "noir-round-v1", build: BUILD_VERSION, players: 3,
    round: {result: "Investigators escaped", elapsedSeconds: 150,
      captures: 1, rescues: 1, escaped: 2, investigators: 2, records: 3, transmitted: true}
  });
  assert.deepEqual(completedRound(s, "private-hunter"), report);
  assert.equal(completedRound(s, "new-joiner"), null);
  assert.doesNotMatch(JSON.stringify(report), /private-hunter|guest-secret|investigator-key|new-joiner/);
  assert.equal(completedRound(null, "guest-secret"), null);
});

test("interrupted rounds retain the original group size and never award a win", () => {
  const s = start([1, 2, 3, 4, 5, 6]); s.end = "Player left — restart round"; s.time = 840;
  const report = completedRound(s, 1);
  assert.equal(report.players, 6);
  assert.equal(report.round.investigators, 5);
  assert.equal(report.round.result, "Interrupted");
  assert.equal(report.round.elapsedSeconds, 60);
  assert.equal(completedRound(start([1, 2]), 1), null);
});

test("elapsed clock remains legible and report build matches package version", () => {
  assert.equal(formatElapsed(0), "0:00");
  assert.equal(formatElapsed(599), "9:59");
  assert.equal(formatElapsed(900), "15:00");
  assert.equal(BUILD_VERSION, JSON.parse(readFileSync(new URL("../package.json", import.meta.url))).version);
});
