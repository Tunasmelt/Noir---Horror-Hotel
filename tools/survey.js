import { start } from "../shared/match.js";
import { blocked, place, lifts } from "../shared/world.js";
import { views } from "../src/views.js";
export function survey() {
  const s = start([0, 1]);
  s.open = [true, true, true, true];
  const results = [];
  for (const [label, x, z, x0, x1, z0, z1] of [
    ["Hotel", 0, 8, -15, 18, -24, 21],
    ["Basement", -40, 4, -48, -32, -16, 7],
    ["Roof", 40, 4, 29, 51, -11, 7],
  ]) {
    const k = 10,
      w = (x1 - x0) * k + 1,
      h = (z1 - z0) * k + 1,
      seen = new Uint8Array(w * h),
      queue = [];
    const id = (x, z) =>
      Math.round((x - x0) * k) + w * Math.round((z - z0) * k);
    function visit(i) {
      if (seen[i]) return;
      const a = x0 + (i % w) / k,
        b = z0 + Math.floor(i / w) / k;
      if (blocked(s, a, b)) {
        seen[i] = 1;
        return;
      }
      if (i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1))
        throw Error("Boundary leak " + [a, b]);
      seen[i] = 2;
      queue.push(i);
    }
    visit(id(x, z));
    const areas = new Set();
    for (let j = 0; j < queue.length; j++) {
      const i = queue[j];
      areas.add(place({ x: x0 + (i % w) / k, z: z0 + Math.floor(i / w) / k }));
      visit(i - 1);
      visit(i + 1);
      visit(i - w);
      visit(i + w);
    }
    const starts = [
      ...views,
      ...lifts.map((q) => [q.name + " landing", ...q.to]),
    ].filter(([, a]) => a > x0 && a < x1);
    results.push({
      label,
      areas: [...areas],
      reachableSamples: queue.length,
      starts: starts.length,
      unreachable: starts.filter(([, a, b]) => seen[id(a, b)] !== 2),
    });
  }
  return results;
}
