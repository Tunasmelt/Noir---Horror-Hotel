import { bed } from "./bed.js";
import * as THREE from "three";
import { passages } from "../../shared/world.js";
export function windowBay(k, x, z, a = 0) {
  const { box, lit, lamps } = k;
  const piece = (c, u, y, v, w, h, d) =>
    box(
      c,
      x + u * Math.cos(a) + v * Math.sin(a),
      y,
      z - u * Math.sin(a) + v * Math.cos(a),
      w,
      h,
      d,
      a,
    );
  piece("wood", 0, 1.9, 0, 2.98, 2.32, 0.14);
  const pane = lit(0xffffff);
  pane.userData.windowPane = true;
  pane.map = k.paint((ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#1a2a43");
    sky.addColorStop(0.65, "#668296");
    sky.addColorStop(1, "#30445b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (let l = 0; l < 2; l++)
      for (let i = 0; i < 13; i++) {
        const y =
          144 + 123 * l + Math.sin(i * 29 + z) * 68 + Math.cos(i * 31) * 46;
        ctx.fillStyle = l ? "#192637" : "#354f66";
        ctx.fillRect(i * 43, y, 40, h);
        ctx.fillStyle = l ? "#dfb880" : "#899aa6";
        for (let r = 0; r < 15; r++)
          for (let j = 0; j < 3; j++)
            if (Math.cos(i * 37 + r * 5 + j * 31) > 0.63)
              ctx.fillRect(i * 43 + j * 11 + 5, y + r * 20 + 12, 6, 9);
      }
    for (let i = 0; i < 1000; i++) {
      const u = (i * 73.18) % w,
        v = (i * 47.7 + i * i * 3.3) % h;
      ctx.fillStyle = "#cceaff35";
      ctx.fillRect(u, v, 1, 2 + 9 * Math.sin(i * 56) ** 6);
    }
  });
  piece(pane, 0, 1.93, 0.08, 2.63, 1.99, 0.04);

  for (let j = -1; j <= 1; j++)
    piece("windowIron", j * 0.67, 1.93, 0.121, 0.05, 2, 0.052);
  piece("windowIron", 0, 2.1, 0.12, 2.7, 0.06, 0.067);
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++)
      piece(
        j % 2 ? 0x51212b : 0x742535,
        s * (1.14 + j * 0.1),
        1.68,
        0.17 + (j % 2) * 0.045,
        0.117,
        2.87,
        0.118,
      );
  piece("brass", 0, 3.09, 0.21, 3.5, 0.046, 0.06);
  piece("wood", 0, 0.902, 0.16, 2.63, 0.086, 0.34);
  lamps.push([x + 0.55 * Math.sin(a), 2, z + 0.55 * Math.cos(a), 0x8fcfff, 8]);
}
export function guest(k) {
  const { box, tube, orb, shade, lamp, lamps, lit, surface, label } = k;
  for (const z of [-5, 5]) {
    k.section();
    lamp(-8.5, z + 0.14, 2.84);
    windowBay(k, -13.69, z - 1.34, Math.PI / 2);
    surface("rug", -9.77, 0.008, z + 1.42, 5.55, 0.01, 4.31, 2);
    shade(-11.6, z + 1.39, 6.3, 4.6);
    k.mount(bed(z > 0, k.lite, k.mat), -11.7, 0, z + 1.39);
    box("wood", -12.8, 0.427, z - 1, 1.12, 0.855, 1.1);
    box("marble", -12.8, 0.855, z - 1, 1.14, 0.055, 1.14);
    for (const y of [0.239, 0.608]) {
      box(0x352026, -12.23, y, z - 1, 0.042, 0.321, 1.018);
      box("wood", -12.203, y, z - 1, 0.033, 0.266, 0.947);
      orb("brass", -12.15, y, z - 1, 0.099, 0.075, 0.075);
    }
    tube("brass", -12.8, 0.914, z - 1, 0.354, 0.058, 0.354);
    orb("brass", -12.8, 1.083, z - 1, 0.201, 0.306, 0.201);
    for (const y of [1.278, 1.764])
      tube("brass", -12.8, y, z - 1, 0.577, 0.027, 0.577);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      tube(
        "brass",
        -12.8 + 0.28 * Math.cos(a),
        1.52,
        z - 1 + 0.28 * Math.sin(a),
        0.009,
        0.49,
        0.009,
      );
    }
    tube("brass", -12.8, 1.19, z - 1, 0.08, 0.65, 0.08);
    tube(k.fixture(0xffc884), -12.8, 1.52, z - 1, 0.56, 0.49, 0.56);
    lamps.push([-12.68, 1.38, z - 0.91, 0xff974b, 3]);
    // A hollow cabinet with space behind the sliding fronts.
    box("wood", -5.47, 1.3, z - 4.67, 2.02, 2.6, 0.08);
    box("wood", -5.47, 0.075, z - 4.16, 2.02, 0.15, 1.1);
    for (const side of [-1, 1])
      box("wood", -5.47 + side * 0.96, 1.3, z - 4.16, 0.1, 2.6, 1.1);
    box("wood", -5.47, 2.51, z - 4.16, 2.02, 0.19, 1.1);
    box("wood", -5.47, 2.63, z - 4.16, 2.19, 0.12, 1.26);
    box("wood", -11, 0.48, z - 3, 2, 0.96, 0.83);
    box("marble", -11, 0.934, z - 3, 2.05, 0.052, 0.878);
    box("brass", -11, 0.889, z - 3, 2.014, 0.016, 0.854);
    shade(-11, z - 3, 3.2, 1.85);
    for (let j = 0; j < 3; j++) {
      const y = 0.209 + j * 0.274;
      if (j === 2) {
        box(0x190f0e, -11, y, z - 2.565, 1.92, 0.24, 0.034);
        continue;
      }
      box("wood", -11, y, z - 2.535, 1.85, 0.176, 0.031);
      for (const x of [-11.46, -10.54]) {
        for (const side of [-1, 1])
          orb("brass", x + side * 0.089, y, z - 2.514, 0.05, 0.05, 0.061);
        tube("brass", x, y, z - 2.482, 0.027, 0.181, 0.027, 0, Math.PI / 2);
      }
      box(0x422b28, -11, 0.209 + j * 0.274, z - 2.56, 1.92, 0.239, 0.045);
    }
    label(
      z < 0 ? "101  /  LARK" : "102  /  FINCH",
      -11,
      1.88,
      z - 4.77,
      1.46,
      0.359,
    );
  }
}
export function corridor(k) {
  k.section();
  const { box, lamp, orb, mat, paint, lit, lamps } = k;
  for (const { x } of passages) box("wood", x, 2.98, 0, 2.1, 1.04, 0.34);
  for (const z of [-1.65, 2.91, 7.55]) {
    lamp(0, z, 2.86, k.pendant);
    for (const s of [-1, 1]) {
      box("brass", 0, 3.316, z + 0.147 * s, 7.57, 0.023, 0.039);
      box("wood", s * 2.84, 3.424, z, 0.178, 0.145, 4.56);
      for (const dz of [-0.14, -0.09, 0.09, 0.14])
        box("brass", s * 3.548, 2.067, z + dz, 0.017, 1.964, 0.01);
      for (const y of [1.956, 2.443])
        k.tube("brass", s * 3.408, y, z, 0.208, 0.033, 0.208);
    }
    box("wood", 0, 3.394, z, 8, 0.2, 0.312);
    for (const s of [-1, 1]) {
      box("wood", 3.73 * s, 1.74, z, 0.36, 3.48, 0.426);
      for (const y of [0.21, 1, 3.12, 3.27])
        box("brass", 3.73 * s, y, z, 0.399, 0.064, 0.466);
      box("brass", 3.5 * s, 2.07, z, 0.19, 0.73, 0.15);
      orb(k.sconces, 3.408 * s, 2.2, z, 0.196, 0.465, 0.182);
      lamps.push([3.14 * s, 2.19, z, 0xffa966, 5]);
    }
  }
  for (const x of [-3.76, 3.76])
    for (const z of [0.51, 8.62]) {
      const img = paint((c, w, h) => {
        c.fillStyle = "#435062";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#f2be7a";
        c.beginPath();
        c.arc(x > 0 ? 154 : 340, 142, 64, 0, 7);
        c.fill();
        for (let j = 0; j < 3; j++) {
          c.fillStyle = ["#536069", "#24333b", "#141923"][j];
          for (let x = 0; x < w; x += 4) {
            let y =
              236 +
              j * 93 +
              54 * Math.sin(0.014 * x + j) +
              22 * Math.sin(0.036 * x) +
              k.rnd() * 27;
            c.fillRect(x, y, 5, h - y);
          }
        }
        for (let j = 0; j < 12; j++) {
          let x = k.rnd() * w;
          c.fillStyle = "#10161b";
          c.beginPath();
          c.moveTo(x - 41, 512);
          c.lineTo(x, k.rnd() * 301 + 66);
          c.lineTo(x + 41, 512);
          c.fill();
        }
      });
      const w = z > 7 ? 1.24 : 2.08;
      box("wood", x + 0.016 * Math.sign(x), 1.98, z, 0.093, 1.575, w + 0.122);
      for (const side of [-1, 1])
        box(
          "brass",
          x - 0.01 * Math.sign(x),
          1.98 + 0.767 * side,
          z,
          0.066,
          0.015,
          w + 0.11,
        );
      box("brass", x, 1.98, z, 0.068, 1.45, w);
      box(
        new THREE.MeshLambertMaterial({ map: img }),
        x - Math.sign(x) * 0.043,
        1.98,
        z,
        0.025,
        1.314,
        w - 0.137,
      );
    }
}
