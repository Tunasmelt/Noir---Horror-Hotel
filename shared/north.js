// Ground floor, metres. Both sides of a gate use the same wall cut.
export const northRooms = [
  "North Arcade",
  "Room 103",
  "Room 104",
  "Winter Salon",
  "Laundry",
];
export const linenDoors = [-12, -19.48].map((z, i) => ({
  x: 14,
  z,
  side: true,
  north: i ? "Laundry" : "Arcade",
  south: "Linen",
}));
export const northGates = [
  ...linenDoors,
  { x: -8, z: -10, north: "North Arcade", south: "101" },
  { x: 6.5, z: -10, north: "North Arcade", south: "Security" },
  ...[-8.7, -4.45, 2.3, 10.3].map((x, i) => ({
    x,
    z: -14,
    north: northRooms[i + 1],
    south: "North Arcade",
  })),
  ...[-6, 0, 8].map((x, i) => ({
    x,
    z: -19.5,
    side: true,
    north: northRooms[i + 1],
    south: northRooms[i + 2],
  })),
];
export const locked = [{ x: -14, z: -12, name: "105" }];
export const northWalls = [
  [0, -22, 28.3, 0.3],
  [-14, -16, 0.3, 12.3],
  [14, -21.24, 0.3, 1.52],
  [14, -15.74, 0.3, 5.48],
  [14, -10.5, 0.3, 1],
  [15.4, -22, 3.1, 0.3],
  [15.4, -10, 3.1, 0.3],
  [16.8, -16, 0.3, 12.3],
];
for (const z of [-10, -14]) {
  let edge = -14;
  for (const { x } of northGates.filter((g) => g.z === z)) {
    northWalls.push([(edge + x - 1) / 2, z, x - 1 - edge, 0.3]);
    edge = x + 1;
  }
  northWalls.push([(edge + 14) / 2, z, 14 - edge, 0.3]);
}
for (const { x, z } of northGates.filter((g) => g.side && g.x !== 14)) {
  for (const [a, b] of [
    [-22, z - 1],
    [z + 1, -14],
  ])
    northWalls.push([x, (a + b) / 2, 0.3, b - a]);
}
export const northBeds = [
  [-11.76, -16.53],
  [-2.24, -16.53],
];
export const pillars = [-5.7, 4.9];
export const piano = [4.88, -17.2, 2.54, 1.12];
export const machines = [12.97, -16.67, 1.3, 3.6];
export const northSolid = [
  ...northBeds.map(([x, z]) => [x, z, 3.7, 2.67]),
  ...pillars.map((x) => [x, -12, 0.64, 0.64]),
  piano,
  machines,
  [0, -10.48, 1.35, 0.64],
];
export function northName(x, z) {
  return northRooms[z >= -14 ? 0 : x < -6 ? 1 : x < 0 ? 2 : x < 8 ? 3 : 4];
}
export const runners = [
  [0, -12, 27.5, 2.48],
  [4.7, -17.4, 4.36, 3.95],
];
