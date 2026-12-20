// Small clues to the evacuation, kept off the navigation paths.
export function traces(k) {
  const { box, orb, shade, rnd } = k;
  k.section();
  shade(1.34, -5.7, 1.76, 1.19);
  for (const [x, z] of [
    [0.19, -5.05],
    [-2.45, 2],
    [10.83, -4],
    [7.91, -6.5],
    [-9, 4.1],
  ]) {
    for (let j = 0; j < 6; j++) {
      const u = x + rnd() * 1.54 - 0.774,
        v = z + rnd() * 1.28 - 0.64,
        a = rnd() * 3.14,
        y = 0.028 + j * 0.0015;
      box(j % 2 ? "linen" : 0xb99a77, u, y, v, 0.223, 0.001, 0.308, a);
      for (let r = 0; r < 5; r++)
        box(
          0x72574a,
          u + Math.sin(a) * (0.027 * r - 0.1),
          y + 0.001,
          v + Math.cos(a) * (0.027 * r - 0.1),
          0.151,
          0.001,
          0.006,
          a,
        );
    }
  }
  // Trail of old rust-red stains toward Room 102
  for (let j = 0; j < 22; j++) {
    let x = -3.21 - j * 0.199,
      z = 5 + 0.285 * Math.sin(j * 0.83);
    const a = 0.034 + rnd() * 0.109;
    orb(0x4b1916, x, 0.024, z, a, 0.004, a * 1.21);
  }
  for (let i = 0; i < 8; i++) {
    box(0x60362c, 9.16 + i * 0.221, 0.569, 4.886, 0.204, 0.826, 0.06);
    box("brass", 9.16 + i * 0.221, 0.841, 4.85, 0.089, 0.039, 0.019);
    if (i < 2)
      box("iron", 10.9 + (i * 2 - 1) * 1.135, 0.527, 1.82, 0.06, 0.89, 0.053);
  }
  for (let i = 0; i < 3; i++) {
    box("wood", 9.818, 0.284 + i * 0.328, -3.471, 1.423, 0.274, 0.079);
    box("brass", 9.818, 0.284 + i * 0.328, -3.413, 0.27, 0.037, 0.05);
  }
}
