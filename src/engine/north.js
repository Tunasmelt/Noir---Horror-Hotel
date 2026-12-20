import {
  northGates,
  locked,
  northBeds,
  pillars,
  piano,
  machines,
  runners,
} from "../../shared/north.js";
import { windowBay } from "./rooms.js";
import { bed } from "./bed.js";
const half = Math.PI / 2;
function portal(k, { x, z, side, north, south }) {
  const a = side ? half : 0;
  const piece = (m, u, y, v, w, h, d) =>
    k.box(m, x + (side ? v : u), y, z + (side ? -u : v), w, h, d, a);
  piece("wood", 0, 3, 0, 2.15, 1.06, 0.42);
  for (const s of [-1, 1]) {
    piece("wood", s, 1.25, 0, 0.14, 2.5, 0.48);
    piece("brass", s * 0.936, 1.25, 0, 0.032, 2.5, 0.49);
    for (const y of [0.16, 2.32, 2.41])
      piece("brass", s, y, 0, 0.19, 0.055, 0.52);
    k.label(
      (s > 0 ? north : south).toUpperCase(),
      x + (side ? s * 0.235 : 0),
      2.79,
      z + (side ? 0 : s * 0.235),
      1.7,
      0.37,
      a + (s > 0 ? 0 : Math.PI),
    );
  }
  piece("brass", 0, 2.48, 0, 2.25, 0.064, 0.51);
  piece("brass", 0, 3.09, 0, 2.1, 0.024, 0.45);
  piece("brass", 0, 0.014, 0, 1.92, 0.014, 0.11);
}
function seal(k, { x, z, name }) {
  const s = Math.sign(x);
  k.box("iron", x - s * 0.2, 1.29, z, 0.1, 2.58, 1.88);
  for (const y of [0.55, 1.78])
    k.box("wood", x - s * 0.26, y, z, 0.04, 0.97, 1.63);
  for (const y of [0.8, 1.52])
    k.box(0x351d16, x - s * 0.31, y, z, 0.066, 0.145, 2.14);
  for (const n of [-1, 1])
    k.box("brass", x - s * 0.28, 1.32, z + n * 0.95, 0.1, 2.64, 0.065);
  k.label(
    name.toUpperCase() + "  /  LOCKED",
    x - s * 0.32,
    2.68,
    z,
    1.7,
    0.38,
    -s * half,
    "#461d20",
  );
}
function upright(k) {
  const [x, z, w, d] = piano;
  const { box, shade } = k,
    c = 0x1b1516;
  shade(x, z, w * 1.45, 2.2);
  box(c, x, 0.72, z - 0.2, w, 1.44, d - 0.4);
  box("wood", x, 1.12, z + 0.18, w - 0.24, 0.44, 0.04);
  box("brass", x, 1.39, z + 0.17, w, 0.028, 0.055);
  box("brass", x, 0.91, z + 0.18, w - 0.19, 0.02, 0.055);
  for (const s of [-1, 1]) {
    box(c, x + s * 1.18, 0.4, z + 0.3, 0.13, 0.8, 0.48);
    box("brass", x + s * 1.18, 0.08, z + 0.33, 0.14, 0.074, 0.44);
  }
  box(c, x, 0.751, z + 0.31, w, 0.098, 0.5);
  for (let i = 0; i < 42; i++) {
    const u = x - 1.025 + 0.05 * i;
    box(0xdac6a0, u, 0.81, z + 0.34, 0.048, 0.038, 0.39);
    if (![2, 6].includes(i % 7))
      box(0x100e0c, u + 0.024, 0.845, z + 0.265, 0.027, 0.049, 0.229);
  }
  for (const u of [-0.1, 0, 0.1])
    box("brass", x + u, 0.085, z + 0.29, 0.047, 0.025, 0.21);
  k.label("H O L L O W", x, 1.12, z + 0.206, 0.64, 0.14);
}
function laundry(k) {
  const { box, tube, orb, shade } = k,
    [x, z, w, d] = machines;
  k.surface("tile", 11, 0.005, -18, 5.75, 0.01, 7.76, 2.4);
  k.surface("enamel", 13.74, 1.59, -16.295, 0.08, 3.18, 4.25, 1.4);
  k.surface("enamel", 13.74, 1.59, -21.18, 0.08, 3.18, 1.28, 1);
  shade(x, z, w * 2, d * 1.26);
  for (const n of [-1, 0, 1]) {
    const u = z + n * 1.2;
    box("iron", x, 0.73, u, w, 1.46, 1.145);
    box("enamel", x - 0.65, 0.74, u, 0.045, 1.39, 1.086);
    for (const [c, r, a] of [
      ["iron", 0.891, 0.704],
      ["brass", 0.79, 0.727],
      [0x11202a, 0.733, 0.746],
    ])
      tube(c, x - a, 0.637, u, r, 0.052, r, 0, half);
    box("iron", x - 0.7, 1.259, u, 0.074, 0.192, 0.94);
    orb(k.bulb, x - 0.751, 1.26, u - 0.31, 0.025, 0.05, 0.05);
    for (const f of [0, 0.27])
      tube("brass", x - 0.744, 1.26, u + f, 0.128, 0.055, 0.128, 0, half);
  }
  for (const u of [z - 0.82, z + 0.36])
    for (let n = 0; n < 4; n++)
      box(
        n % 2 ? "linen" : "enamel",
        x - 0.093,
        1.528 + n * 0.118,
        u,
        0.73,
        0.115,
        0.85,
        0.06 * Math.sin(n),
      );
  for (const u of [-16.4, -19.7]) {
    box("iron", 10.89, 3.38, u, 2.72, 0.196, 0.38);
    box(k.fixture(0xb1eced), 10.89, 3.264, u, 2.55, 0.068, 0.23);
    k.lamps.push([10.89, 3, u, 0xbfedfe, 20]);
  }
}
export function northWing(k) {
  k.section();
  k.surface("floor", 0, -0.08, -16, 28, 0.16, 12);
  k.surface("plaster", 0, 3.57, -16, 28, 0.14, 12, 4);
  for (const gate of northGates) portal(k, gate);
  for (const end of locked) seal(k, end);
  for (const [x, z, w, d] of runners)
    k.surface("rug", x, 0.009, z, w, 0.015, d, 2.48);
  for (const n of [-1, 1])
    for (const off of [1.07, 1.15])
      k.box("brass", 0, 0.018, -12 + n * off, 27.5, 0.002, 0.023);
  for (const x of pillars) {
    k.shade(x, -12, 1.66, 1.66);
    k.box("wood", x, 1.75, -12, 0.53, 3.5, 0.53);
    for (const y of [0.19, 3.18]) k.box("marble", x, y, -12, 0.64, 0.38, 0.64);
    for (const y of [0.41, 0.51, 2.93, 3.02])
      k.box("brass", x, y, -12, 0.62, 0.047, 0.62);
    for (const s of [-1, 1])
      for (const n of [-1, 1])
        k.box(
          "brass",
          x + 0.257 * s,
          1.72,
          -12 + n * 0.257,
          0.026,
          2.54,
          0.026,
        );
  }
  for (const x of [-10.44, -3.07, 2.21, 9.3]) {
    k.lamp(x, -12, 2.77);
    k.box("wood", x, 3.39, -12, 0.19, 0.22, 4);
  }
  k.box("wood", 0, 0.58, -10.48, 1.35, 1.16, 0.64);
  k.box("brass", 0, 1.145, -10.48, 1.36, 0.05, 0.65);
  k.label("N O R T H    A R C A D E", 0, 2.65, -10.27, 3.35, 0.49, Math.PI);
  for (const [i, [x, z]] of northBeds.entries()) {
    k.section();
    const roomBed = bed(i === 1, k.lite, k.mat);
    if (i) roomBed.rotation.y = Math.PI;
    k.mount(roomBed, x, 0, z);
    k.shade(x, z, 5.23, 4.14);
    k.lamp(i ? -3 : -9.74, -17.85);
    windowBay(k, i ? -3 : -10, -21.66);
  }
  k.section();
  windowBay(k, 4, -21.66);
  k.lamp(4, -18.58, 2.76);
  upright(k);
  k.section();
  laundry(k);
}
