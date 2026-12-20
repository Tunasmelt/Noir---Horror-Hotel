import { walls, doors, lifts } from "../../shared/world.js";
export function shell(k) {
  const { box, tube, orb, lamp, lamps, surface, label, lit, shade } = k;
  surface("floor", 0, -0.08, 0, 28, 0.16, 20);
  surface("plaster", 0, 3.57, 0, 28, 0.14, 20, 4);
  for (const [x, z, w, d] of walls) {
    if (Math.abs(x) > 25 || z > 10 || z === -6.5) continue;
    if (z < -10) k.section();
    surface("paper", x, 1.75, z, w, 3.5, d, 2.25);
    for (const [y, h, m, t] of [
      [0.48, 0.96, "wood", 0.05],
      [0.09, 0.15, 0x241820, 0.1],
      [0.92, 0.065, "brass", 0.12],
      [1, 0.09, "wood", 0.15],
      [3.33, 0.16, "wood", 0.17],
      [3.22, 0.035, "brass", 0.21],
    ]) {
      box(m, x, y, z, w + t, h, d + t);
    }
    for (let j = 0.16; j < Math.max(w, d); j += 0.94)
      box(
        0x321f1c,
        x + (w > d ? j - w / 2 : 0),
        0.5,
        z + (w > d ? 0 : j - d / 2),
        w > d ? 0.046 : w + 0.087,
        0.75,
        d > w ? 0.046 : d + 0.087,
      );
  }
  surface("rug", 0, 0.009, 1.98, 2.68, 0.015, 15.85, 2.68);
  for (const sign of [-1, 1])
    for (const a of [1.16, 1.23])
      box("brass", sign * a, 0.018, 1.98, 0.025, 0.003, 15.85);
  for (const [x, z] of doors) {
    box("wood", x, 3, z, 0.39, 1.2, 2.08);
    for (const s of [-1, 1]) {
      box("wood", x, 1.25, z + s * 1, 0.51, 2.5, 0.17);
      box("brass", x, 1.25, z + s * 0.92, 0.52, 2.5, 0.024);
    }
    box("brass", x, 2.49, z, 0.51, 0.05, 2.3);
    const sign = Math.sign(x);
    const text =
      x < 0 ? (z < 0 ? "101" : "102") : z < 0 ? "SECURITY" : "KITCHEN";
    for (const s of [-1, 1])
      label(text, x + 0.206 * s, 2.77, z, 1.23, 0.325, (s * Math.PI) / 2);
  }
  for (const l of lifts.filter((l) => Math.abs(l.x) < 20)) {
    const { x } = l;
    for (const s of [-1, 1]) {
      box("brass", x + 0.88 * s, 1.25, -9.68, 0.11, 2.5, 0.27);
      box("iron", x + 0.407 * s, 1.22, -9.73, 0.786, 2.42, 0.27);
      for (let j = 1; j < 6; j++)
        box("brass", x + j * 0.132 * s, 1.22, -9.586, 0.012, 2.36, 0.018);
    }
    label(
      l.name === "Roof" ? "▲  ROOF" : "▼  BASEMENT",
      x,
      2.68,
      -9.55,
      1.79,
      0.34,
    );
  }
}
export function reception(k) {
  const { box, tube, orb, lamp, lamps, surface, label, lit, shade } = k;
  k.section();
  shade(0, -6.5, 6, 2.4);
  box("wood", 0, 0.55, -6.5, 3.55, 1.1, 0.85);
  for (const s of [-1, 1]) {
    for (const dx of [0.88, 1.59]) {
      box(0x352022, s * dx, 0.56, -6.04, 0.241, 0.924, 0.087);
      for (let i = -2; i <= 2; i++)
        tube("wood", s * dx + i * 0.039, 0.553, -5.995, 0.035, 0.769, 0.035);
      for (const y of [0.172, 0.951]) {
        box("brass", s * dx, y, -6.002, 0.244, 0.047, 0.089);
        box(
          "wood",
          s * dx,
          y + (y > 0.5 ? 0.041 : -0.041),
          -6.013,
          0.26,
          0.053,
          0.128,
        );
      }
    }
    const a = 1.235 * s;
    box(0x24171b, a, 0.55, -6.058, 0.491, 0.818, 0.043);
    box("wood", a, 0.55, -6.027, 0.406, 0.762, 0.035);
    for (const side of [-1, 1]) {
      box("brass", a + 0.184 * side, 0.55, -6.004, 0.012, 0.668, 0.013);
      box("brass", a, 0.55 + side * 0.331, -6.004, 0.372, 0.012, 0.013);
    }
    for (let i = -3; i <= 3; i++) {
      const angle = i * 0.225;
      box(
        "brass",
        a + Math.sin(angle) * 0.111,
        0.463 + Math.cos(angle) * 0.111,
        -5.991,
        0.014,
        0.226,
        0.013,
        0,
        -angle,
      );
    }
    orb("brass", a, 0.45, -5.985, 0.074, 0.074, 0.034);
  }
  box("marble", 0, 0.55, -6.039, 1.56, 0.85, 0.087);
  for (const y of [0.19, 0.222, 0.883, 0.914])
    box("brass", 0, y, -5.989, 1.52, 0.012, 0.014);
  for (const y of [0.08, 1.026]) box("wood", 0, y, -6.5, 3.638, 0.115, 1.009);
  for (const y of [0.11, 0.995]) box("brass", 0, y, -6.5, 3.65, 0.022, 1.016);
  box("marble", 0, 1.127, -6.5, 3.79, 0.1, 1.04);
  box("brass", 0, 1.096, -6.5, 3.797, 0.011, 1.044);
  box("brass", 0, 1.16, -6.5, 3.797, 0.008, 1.044);
  box("wood", 0, 1.68, -9.66, 3.05, 2, 0.34);
  for (let j = -5; j <= 5; j++)
    for (let l = 0; l < 4; l++) {
      const x = j * 0.252,
        y = 1.02 + l * 0.321;
      box(0x221a19, x, y, -9.47, 0.22, 0.289, 0.065);
      box("brass", x, y - 0.128, -9.429, 0.101, 0.03, 0.021);
      if ((j - l) % 3 !== 0) {
        box(
          (j + l) % 2 ? 0x9b4642 : 0x437169,
          x - 0.026,
          y - 0.003,
          -9.422,
          0.048,
          0.092,
          0.013,
          0,
          -0.28,
        );
        box("brass", x + 0.015, y - 0.048, -9.42, 0.041, 0.022, 0.016);
        tube("brass", x, y, -9.42, 0.018, 0.135, 0.018);
        orb("brass", x, y + 0.07, -9.42, 0.07, 0.07, 0.022);
      }
    }
  label("H O L L O W", 0, 2.67, -9.4, 3.25, 0.6);
  label("RECEPTION", 0, 0.575, -5.98, 1.45, 0.304);
  // Open ledger, desk bell, rotary phone and green banker's lamp.
  box(0x502029, 0, 1.181, -6.36, 0.688, 0.008, 0.406, 0.13);
  for (const y of [1.253, 1.286, 1.621])
    tube("brass", -1.46, y, -6.4, 0.088, 0.029, 0.088);
  for (const s of [-1, 1]) {
    orb("brass", -1.46 + 0.263 * s, 1.752, -6.4, 0.052, 0.067, 0.065);
    tube(
      "brass",
      -1.46 + 0.129 * s,
      1.679,
      -6.4,
      0.018,
      0.296,
      0.018,
      0,
      -s * 1.093,
    );
  }
  tube("brass", -1.646, 1.579, -6.36, 0.008, 0.238, 0.008);
  orb("brass", -1.646, 1.455, -6.36, 0.023, 0.043, 0.023);
  for (const s of [-1, 1]) {
    box("linen", s * 0.16, 1.209, -6.36, 0.318, 0.055, 0.37, 0.13);
    for (let j = 0; j < 8; j++)
      box(
        0x786654,
        s * 0.16,
        1.238,
        -6.49 + j * 0.036,
        0.24,
        0.002,
        0.004,
        0.13,
      );
  }
  tube("brass", -1.46, 1.21, -6.4, 0.3, 0.06, 0.3);
  tube("brass", -1.46, 1.476, -6.4, 0.035, 0.54, 0.035);
  orb(0x1a6848, -1.46, 1.764, -6.4, 0.57, 0.214, 0.3);
  box(k.fixture(0xffe599), -1.46, 1.69, -6.4, 0.42, 0.061, 0.209);
  lamps.push([-1.46, 1.55, -6.22, 0xffca79, 2.3]);
  lamp(0, -5.3, 2.95);
  lamp(0, -8.2, 2.94);
}
