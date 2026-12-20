// The lift, breaker and both existing tank banks keep their original coordinates.
export const plantWalls = [
  [-47, -4.5, 0.3, 21.3],
  [-33, -4.5, 0.3, 21.3],
  [-40, -15, 14, 0.3],
  [-40, 6, 14, 0.3],
  [-46.5, -6, 1, 0.3],
  [-40, -6, 8, 0.3],
  [-33.5, -6, 1, 0.3],
  [-40, -14.25, 0.3, 1.5],
  [-40, -10.25, 0.3, 2.5],
  [-40, -6.5, 0.3, 1],
];
export const plantDoors = [
  [-45, -6, 0],
  [-35, -6, 0],
  [-40, -8, 1],
  [-40, -12.5, 1],
];
export const lockers = [-45.38, -34.62].map((x) => ({
  x,
  z: -13.47,
  name: "locker",
}));
export const boiler = [-43.67, -10.3, 2.24, 2.26],
  bench = [-36.5, -10.3, 2.85, 1.44];
export const plantSolid = [
  boiler,
  bench,
  ...lockers.map(({ x, z }) => [x, z - 0.69, 2.05, 1.13]),
  [-40, 5.71, 2.57, 0.28],
];
