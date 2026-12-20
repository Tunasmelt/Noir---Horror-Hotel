export const banks = [32.1, 47.9],
  beds = [-2.96, 2.96];
export const exteriorSolids = [
  ...banks.map((x) => [x, -3.8, 1.65, 3.6]),
  ...banks.flatMap((x) => [1.8, -6.38].map((z) => [x, z, 0.11, 0.11])),
  ...beds.map((x) => [x, 15, 0.7, 2.6]),
  ...[-1, 1].flatMap((d) => [
    [40 + d * 1.94, -5.14, 0.24, 0.24],
    [5.91 * d, 12.22, 0.14, 0.14],
    [5.91 * d, 17.67, 0.14, 0.14],
    [2.504 * d, 19.6, 0.44, 0.56],
    [5.496 * d, 19.6, 0.44, 0.56],
    [4 * d, 19.63, 2.65, 0.45],
  ]),
];
export function opening(s) {
  if (!s?.sent) return 0;
  if (s.gateAge == null) return 1;
  const t = Math.min(1, Math.max(0, s.gateAge / 1.35));
  return t * t * (3 - 2 * t);
}
