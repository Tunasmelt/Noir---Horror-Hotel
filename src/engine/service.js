import * as T from "three";
import { windowBay } from "./rooms.js";
export function returnLift(k, x) {
  const { box, label } = k;
  box("iron", x, 1.43, 5.71, 2.57, 2.86, 0.28);
  for (let j = -6; j <= 6; j++)
    box("brass", x + j * 0.174, 1.29, 5.549, 0.018, 2.51, 0.034);
  label("RECEPTION", x, 2.62, 5.54, 2, 0.38, Math.PI);
}
export function basement(k) {
  k.section();
  const { box, tube, surface, lamps, lit, label, orb, shade } = k;
  surface("stone", -40, -0.1, 0, 14, 0.2, 12, 4);
  surface("plaster", -40, 3.59, 0, 14, 0.18, 12);
  for (const s of [-1, 1]) {
    const x = -40 + s * 4;
    shade(x, 0, 4.1, 5.7);
    for (const z of [-0.67, 0.85]) {
      tube("iron", x, 1.19, z, 1.42, 2.38, 1.42);
      orb("iron", x, 2.37, z, 1.42, 0.59, 1.42);
      for (const y of [0.4, 1.91, 2.32])
        tube(0x926448, x, y, z, 1.49, 0.09, 1.49);
      tube(0x92553b, x, 2.894, z, 0.219, 0.974, 0.219);
    }
    for (let j = 0; j < 4; j++)
      tube(
        j % 2 ? "iron" : 0x995538,
        -40,
        3.12,
        -4.4 + j * 2.1,
        0.139,
        13.92,
        0.139,
        0,
        Math.PI / 2,
      );
    box(k.fixture(0xaccadd), -40, 2.93, s * 2.44, 2.62, 0.084, 0.188);
    lamps.push(
      [-40, 2.76, s * 2.44, 0xb6d4ec, 16],
      [x, 1.75, -2.3, 0xff4927, 6],
    );
  }
  shade(-40, -4.62, 5.88, 3.06);
  shade(-42.57, -4.56, 1.73, 1.34);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = -40 + s * (2.33 + j * 0.54);
      tube(j === 1 ? "iron" : 0x90543a, x, 1.57, -5.54, 0.168, 3.14, 0.168);
      for (const y of [0.37, 1.5, 2.71])
        tube("iron", x, y, -5.54, 0.207, 0.129, 0.207);
      tube(
        0x895138,
        -40 + s * 2.79,
        1.65 + 0.37 * j,
        -5.48,
        0.119,
        2.02,
        0.119,
        0,
        Math.PI / 2,
      );
    }
    box("iron", -40 + s * 1.27, 2.268, -4.545, 0.145, 0.39, 0.083);
  }
  box("iron", -40, 1.04, -4.63, 3.32, 2.08, 1.44);
  for (const x of [-41, -40, -39]) {
    box(0x47565a, x, 1.05, -3.88, 0.923, 1.84, 0.1);
    for (const side of [-1, 1]) {
      for (const y of [0.205, 1.929])
        orb("brass", x + side * 0.382, y, -3.813, 0.058, 0.058, 0.042);
      box("iron", x + side * 0.401, 1.076, -3.815, 0.034, 1.344, 0.056);
    }
    if (x !== -40) {
      for (let j = 0; j < 5; j++) {
        const t = x - 0.256 + 0.128 * j;
        box("iron", t, 1.07, -3.802, 0.092, 0.229, 0.043);
        orb(
          j === 1 ? 0xbc5648 : 0xc4ab78,
          t,
          1.102,
          -3.766,
          0.061,
          0.06,
          0.039,
        );
      }
    }
    if (x === -40) {
      orb(0x141921, x, 1.56, -3.78, 0.427, 0.427, 0.085);
      orb(lit(0xffdaa1), x, 1.56, -3.75, 0.364, 0.364, 0.064);
    }
    for (let j = 0; j < 6; j++)
      box(0x171b22, x, 0.311 + j * 0.068, -3.817, 0.64, 0.036, 0.053);
  }
  label("MAIN   •   POWER", -40, 2.39, -4.35, 3, 0.45, 0, "#38181a");
  returnLift(k, -40);
}
export function kitchen(k) {
  k.section();
  const { box, tube, surface, lamps, lit, label, orb, shade } = k;
  surface("tile", 9, 0.006, 5, 9.61, 0.012, 9.63, 3.3);
  surface("enamel", 11.085, 1.63, 0.245, 5.17, 3.15, 0.066, 2.24);
  surface("enamel", 13.75, 1.63, 5, 0.08, 3.15, 9.5, 2.24);
  box("iron", 11.085, 2.624, 0.304, 5.17, 0.096, 0.076);
  for (const x of [9.85, 12.61]) {
    for (const y of [1.41, 1.97]) {
      box("wood", x, y, 0.48, 1.21, 0.056, 0.38);
      for (const side of [-1, 1])
        box("iron", x + side * 0.451, y - 0.091, 0.411, 0.038, 0.211, 0.225);
      for (let j = 0; j < 4; j++) {
        const u = x - 0.425 + j * 0.262;
        tube(j % 2 ? "linen" : 0x586d64, u, y + 0.168, 0.493, 0.18, 0.27, 0.18);
        tube("brass", u, y + 0.313, 0.493, 0.19, 0.025, 0.19);
        box(0x493129, u, y + 0.184, 0.582, 0.101, 0.054, 0.014);
      }
    }
  }
  for (let j = 0; j < 4; j++) {
    const x = 9.75 + j * 0.772;
    box(0x252222, x, 0.496, 1.793, 0.735, 0.769, 0.039);
    box("wood", x, 0.453, 1.823, 0.682, 0.628, 0.032);
    box("iron", x, 0.731, 1.855, 0.237, 0.039, 0.053);
  }
  box("marble", 10.9, 0.949, 1.12, 3.21, 0.072, 1.386);
  windowBay(k, 13.7, 3, -Math.PI / 2);
  const steel = 0x929797;
  box("iron", 13.06, 0.49, 5, 1.23, 0.98, 8.71);
  for (const z of [2.42, 3.74]) {
    box("iron", 13.03, 1.066, z, 0.817, 0.02, 1.08);
    box(0x243333, 13.03, 1.078, z, 0.72, 0.012, 0.954);
    tube(steel, 13.498, 1.24, z, 0.058, 0.366, 0.058);
    tube(steel, 13.29, 1.395, z, 0.056, 0.433, 0.056, 0, Math.PI / 2);
    tube(steel, 13.087, 1.35, z, 0.067, 0.119, 0.067);
  }
  box(steel, 13.06, 1, 5, 1.31, 0.12, 8.71);
  for (let j = 0; j < 8; j++) {
    if (j === 6) continue;
    box(0x496160, 12.423, 0.55, 1.26 + j * 1.075, 0.052, 0.802, 1);
    box("brass", 12.376, 0.813, 1.26 + j * 1.075, 0.074, 0.04, 0.382);
  }
  for (const z of [5.5, 6.25, 7, 7.75]) {
    tube("iron", 13, 1.09, z, 0.546, 0.072, 0.546);
    tube(steel, 13, 1.34, z, 0.41, 0.5, 0.41);
    tube("iron", 13, 1.616, z, 0.455, 0.092, 0.455);
  }
  box("iron", 13, 2.69, 6.6, 1.56, 0.6, 3.48);
  for (let j = 0; j < 15; j++)
    box(steel, 12.18, 2.664, 5.14 + 0.205 * j, 0.072, 0.319, 0.058);
  shade(9.75, 5.6, 5, 2.7);
  box("wood", 9.75, 0.529, 5.6, 3, 1.058, 1.39);
  box("linen", 9.75, 1.083, 5.6, 3.12, 0.1, 1.474);
  // The island top is the entire vault lane. Place crockery on the pantry.
  for (let j = 0; j < 6; j++)
    tube("linen", 10.8, 1.001 + j * 0.031, 1.16, 0.4, 0.029, 0.4);
  box("wood", 10.9, 0.492, 1.12, 3.18, 0.984, 1.33);
  label("PANTRY", 11.22, 1.98, 0.318, 1.33, 0.4);
  for (const z of [2, 5.4, 8.3]) {
    box("iron", 9.74, 3.19, z, 2.81, 0.211, 0.47);
    box(k.fixture(0xe4efdd), 9.74, 3.066, z, 2.7, 0.077, 0.34);
    lamps.push([9.74, 2.83, z, 0xe4f1dd, 15]);
  }
}
export function security(k) {
  k.section();
  const { box, label, surface, lamps, lit, shade, paint } = k;
  box("wood", 10.85, 0.48, -8.35, 4.74, 0.96, 1.35);
  box("iron", 10.85, 1, -8.35, 4.95, 0.12, 1.47);
  const loader = new T.TextureLoader();
  let feed = 0;
  for (const x of [9.28, 10.85, 12.42]) {
    for (const y of [0.202, 0.494, 0.786]) {
      box(0x281f1c, x, y, -7.666, 1.509, 0.274, 0.039);
      box("wood", x, y, -7.635, 1.429, 0.223, 0.034);
      box("brass", x, y, -7.596, 0.332, 0.038, 0.051);
    }
  }
  for (const y of [1.532, 2.365])
    for (const x of [9.41, 10.82, 12.23]) {
      box("iron", x, y, -8.643, 1.37, 0.79, 0.94);
      // Still recordings on the physical CRTs. The interactive camera remains live.
      const glass = k.fixture(0x70be99);
      glass.map = loader.load("/feeds/" + feed++ + ".jpg");
      glass.map.colorSpace = T.SRGBColorSpace;
      box(0x161b1c, x, y, -8.167, 1.297, 0.724, 0.075);
      box(glass, x - 0.051, y, -8.121, 1.117, 0.627, 0.036);
      for (const dy of [-0.21, -0.099, 0.012])
        k.orb("iron", x + 0.578, y + dy, -8.102, 0.073, 0.073, 0.063);
      k.orb(
        k.fixture(0x91d674),
        x + 0.578,
        y + 0.235,
        -8.109,
        0.032,
        0.032,
        0.038,
      );
    }
  label("NIGHT   WATCH", 10.82, 2.99, -8.61, 2.7, 0.362);
  for (let j = 0; j < 9; j++) {
    box("iron", 13.2, 1.02, -5.89 + j * 0.565, 0.97, 2.04, 0.53);
    for (let l = 0; l < 4; l++)
      box(
        "brass",
        12.69,
        0.286 + l * 0.485,
        -5.89 + j * 0.565,
        0.055,
        0.054,
        0.188,
      );
  }
  box("wood", 9.82, 0.605, -4.35, 1.58, 1.21, 1.72);
  for (let j = 0; j < 10; j++)
    box(
      j % 2 ? "linen" : "wood",
      9.82,
      1.234 + 0.06 * j,
      -4.35,
      0.772,
      0.059,
      0.992,
      0.134 * j,
    );
  lamps.push(
    [10.89, 2.173, -7.38, 0x65ffdf, 11],
    [7.62, 2.625, -4, 0xffaf62, 10],
  );
  box(k.fixture(0xf2bc72), 7.62, 3.162, -4, 0.64, 0.14, 0.64);
}
