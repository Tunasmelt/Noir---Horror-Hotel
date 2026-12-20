import test from "node:test";
import { start, action, resolve } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { itinerary } from "./itinerary.js";
for (const count of [5, 6])
  for (const detour of [false, true])
    for (const side of [-1, 1]) {
      test(
        count +
          " seats, courtyard pursuit, " +
          (detour ? "suites" : "arcade") +
          ", first exit " +
          (side < 0 ? "west" : "east"),
        () => {
          const s = start(Array.from({ length: count }, (_, i) => i)),
            route = itinerary(detour, side, true);
          while (!s.end) {
            const [p, k] = route.read(s);
            if (!p.out) move(s, p, k, 0.04);
            if (k.use) action(s, p)[1]();
            resolve(s, 0.04);
          }
          console.log(JSON.stringify(route.finish(s)));
        },
      );
    }
