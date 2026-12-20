export const opening = { x: 4, z: -8.2, width: 2, height: 2.52 };
export const panels = {
  frontShutter: { x: 3.68, y: 1.27, z: -6.77, nx: -1 },
  backShutter: { x: 4.32, y: 1.27, z: -6.77, nx: 1 },
  gallery: { x: -3.414, y: 1.27, z: -1.65, nx: 1 },
};
export const settees = [-1, 1].map((side) => [3.425 * side, 8.85, 0.81, 1.86]);
export const halfWall = [
  [4, -9.6, 0.3, 0.8],
  [4, -6.6, 0.3, 1.2],
];
export const nearGate = (x, z, r) =>
  Math.abs(x - opening.x) < 0.12 + r &&
  Math.abs(z - opening.z) < opening.width / 2 + r;
export function shutterBlocks(s, x, z, r) {
  return (s?.shutter?.drop || 0) > (r === 0 ? 0.33 : 0.16) && nearGate(x, z, r);
}
