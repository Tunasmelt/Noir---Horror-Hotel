// Fixed inputs and the same simulation clock as private rooms. The script
// drives one participant at a time, so route costs are not win probabilities.
import { start, action, resolve } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { outcome } from "../src/engine/outcome.js";
import { itinerary } from "./itinerary.js";
import assert from "node:assert/strict";
const rows = [];
for (const count of [5, 6])
  for (const detour of [false, true])
    for (const pursuit of [false, true])
      for (const side of [-1, 1]) {
        const s = start(Array.from({ length: count }, (_, i) => i));
        const route = itinerary(detour, side, pursuit);
        while (!s.end) {
          const [p, k] = route.read(s);
          if (!p.out) move(s, p, k, 0.04);
          if (k.use) action(s, p)[1]();
          resolve(s, 0.04);
        }
        const { events, ...run } = route.finish(s);
        const summary = outcome(s);
        assert.equal(summary.captures, Number(pursuit));
        assert.equal(summary.escaped, 3);
        assert.equal(summary.result, "Investigators escaped");
        rows.push({
          ...run,
          transmit: events.find((e) => e[0] === "Transmit")[2],
          captures: summary.captures,
          escaped: summary.escaped,
        });
      }
console.log(JSON.stringify(rows, null, 2));
