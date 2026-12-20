import test from "node:test";
import assert from "node:assert/strict";
import { start, resolve } from "../shared/match.js";
import { captureState } from "../shared/partner.js";
import { move } from "../shared/movement.js";
import { outcome } from "../src/engine/outcome.js";

test("reports count each change once and exclude identities and incomplete wins", () => {
  const s = start(["private", "hidden", "guest"]);
  const p = s.players[1];
  for (const caught of [true, true, false, false, true])
    captureState(p, caught);
  assert.equal(outcome(s).captures, 2);
  assert.equal(outcome(s).rescues, 1);
  assert.equal(outcome(s).result, "Incomplete");
  s.end = "Player left — restart round";
  assert.equal(outcome(s).result, "Interrupted");
  assert.doesNotMatch(JSON.stringify(outcome(s)), /private|hidden|guest/);
  delete s.end;
  captureState(p, false);
  s.players[2].out = p.out = true;
  resolve(s, 0.04);
  assert.equal(outcome(s).escaped, 2);
  assert.equal(outcome(s).result, "Investigators escaped");
});

for (const seats of [5, 6])
  test(
    seats + " seats finish a 15-minute simulated match with no extraction",
    () => {
      const s = start(Array.from({ length: seats }, (_, i) => i));
      for (let tick = 0; tick < 22500; tick++) {
        assert.ok(!s.end);
        for (const p of s.players) {
          move(
            s,
            p,
            {
              yaw: tick * 0.03,
              x: 0,
              z: tick % 80 < 40 ? 1 : -1,
              light: tick % 200 < 100,
              run: tick % 150 < 50,
            },
            0.04,
          );
          assert.ok(Number.isFinite(p.x + p.z + p.energy + p.battery));
        }
        resolve(s, 0.04);
      }
      assert.equal(outcome(s).elapsedSeconds, 900);
      assert.equal(outcome(s).result, "The Silencer wins");
      assert.equal(outcome(s).escaped, 0);
    },
  );
