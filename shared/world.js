import { exteriorSolids } from "./sky.js";
import { plantWalls, plantSolid, lockers } from "./plant.js";
import { guests } from "./guests.js";
import { northBeds } from "./north.js";
import { halfWall, shutterBlocks, settees } from "./foyer.js";
import { northName, northWalls, northSolid } from "./north.js";
import { placements } from "./placements.js";
import { doors, panelHit } from "./props.js";
export { doors };
export const walls = [
  ...northWalls,
  ...plantWalls,
  [-14, 0, 0.3, 20],
  [14, 0, 0.3, 20],
  [0, -6.5, 3.55, 0.85],
];
export const items = [],
  partitions = [],
  solid = [...northSolid, ...settees],
  lifts = [];
export const terminal = { x: 40, z: -4.35 },
  exits = [
    { x: -4, z: 19 },
    { x: 4, z: 19 },
  ];
for (const side of [-1, 1]) {
  for (const z of [-5, 5]) {
    const x = side * 4;
    if (x === 4 && z === -5) partitions.push(...halfWall);
    else partitions.push([x, z - 3, 0.3, 4]);
    partitions.push([x, z + 3, 0.3, 4]);
    items.push({ x: side * 11, z: z - 2 });
  }
  partitions.push([side * 9, 0, 10, 0.3], [side * 7.9, 10, 12.2, 0.3]);
  walls.push([side * 7, 15, 0.3, 10]);
  const dest = side * 40;
  lifts.push(
    {
      x: side * 2.77,
      z: -9.44,
      to: [dest, 4.1],
      name: side < 0 ? "Basement" : "Roof",
    },
    { x: dest, z: 5.44, to: [side * 2.77, -8.15], name: "Reception" },
  );
  if (dest > 0)
    for (const d of [-1, 1])
      walls.push([dest + d * 10, -2, 0.3, 16], [dest, d * 8 - 2, 20, 0.3]);
}
walls.push([0, 20, 14, 0.3], ...partitions);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function blocked(s, x, z, r = 0.34) {
  const hits = ([a, b, w, h]) =>
    Math.abs(x - a) < w / 2 + r && Math.abs(z - b) < h / 2 + r;
  return (
    shutterBlocks(s, x, z, r) ||
    walls.some(hits) ||
    solid.some(hits) ||
    doors.some((_, i) => panelHit(s, i, x, z, r))
  );
}
export function visible(s, p, q) {
  const n = Math.ceil(dist(p, q) / 0.08);
  for (let i = 1; i < n; i++)
    if (blocked(s, p.x + ((q.x - p.x) * i) / n, p.z + ((q.z - p.z) * i) / n, 0))
      return false;
  return true;
}
export function place({ x, z }) {
  if (x < -25 && z < -6) return x < -40 ? "Boiler room" : "Workshop";
  if (x > 14 && x < 17 && z < -10) return "Linen passage";
  if (z < -10 && Math.abs(x) <= 14.2) return northName(x, z);
  return x > 25
    ? "Rooftop"
    : x < -25
      ? "Basement"
      : z > 10
        ? "Courtyard"
        : x < -4
          ? z < 0
            ? "Room 101"
            : "Room 102"
          : x > 4
            ? z < 0
              ? "Security"
              : "Kitchen"
            : z < -2
              ? "Reception"
              : "Gallery corridor";
}
// Furniture footprints and action points are shared with the server.
export const hiding = [],
  passages = [],
  drawers = [];
for (const side of [-1, 1]) {
  const j = partitions.findIndex(([x, z]) => x === side * 9 && z === 0);
  const divider = partitions[j];
  walls.splice(
    walls.indexOf(divider),
    1,
    [5.25 * side, 0, 2.5, 0.3],
    [11.25 * side, 0, 5.5, 0.3],
  );
  passages.push({ x: side * 7.5, z: 0 });
}
for (const z of [-5, 5]) {
  solid.push(
    [-11.7, z + 1.39, 3.7, 2.67],
    [-5.47, z - 4.16, 2.02, 1.1],
    [-11.01, z - 3, 2, 0.83],
    [-12.8, z - 1, 1.12, 1.1],
  );
  hiding.push(
    { x: -5.47, z: z - 3.42, name: "wardrobe" },
    { x: -9.67, z: z + 1.39, name: "bed" },
  );
}
for (const [i, { x, z }] of guests.entries()) {
  drawers.push({ x, z: z + 0.51 });
  if (i < 2) continue;
  solid.push([x, z, 2, 0.83]);
  const [bx, bz] = northBeds[i - 2],
    exit = i === 3 ? -1 : 1;
  hiding.push({ x: bx + 2.03 * exit, z: bz, name: "bed", exit });
}
hiding.push(...lockers);
solid.push(...plantSolid);
export const breaker = { x: -40, z: -3.68 },
  monitor = { x: 10.84, z: -7.44 },
  phone = { x: 1.285, z: -6.03 };
solid.push(
  [-40, -4.63, 3.32, 1.44],
  [-44, 0.15, 2.14, 3.1],
  [-36, 0.15, 2.14, 3.1],
  [11, 2.35, 1.1, 0.592],
  [9.75, 5.6, 3, 1.39],
  [12.28, 7.71, 0.36, 1.02],
  [13.06, 5, 1.23, 8.71],
  [10.9, 1.12, 3.18, 1.33],
  [10.85, -8.35, 4.74, 1.35],
  [9.82, -4.35, 1.58, 1.72],
  [13.2, -3.68, 0.97, 5.06],
);
solid.push(
  ...exteriorSolids,
  [0, 15, 3.05, 3.05],
  [40, -5, 2.8, 1.12],
  [36, 0, 2.6, 2.65],
  [44, 0, 2.6, 2.65],
);
solid.push(
  // Reception key rack, raised hooks and both lift grilles.
  [0, -9.635, 3.05, 0.49],
  [-2.77, -9.735, 1.87, 0.35],
  [2.77, -9.735, 1.87, 0.35],
  [3.61, 0.12, 0.44, 0.84],
  ...placements
    .filter((p) => p.footprint)
    .map((p) => [p.x, p.z, ...p.footprint]),
);
