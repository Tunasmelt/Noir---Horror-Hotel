import * as T from "three";
import {
  plantWalls,
  plantDoors,
  lockers,
  boiler,
  bench,
} from "../../shared/plant.js";
import { hiding } from "../../shared/world.js";
import { fixtureFraction } from "../../shared/props.js";

export function plant(k) {
  const { box, tube, orb, surface, label, lamps, lit } = k,
    half = Math.PI / 2;
  const copper = 0x965137,
    steel = 0x385459,
    red = 0xff6036,
    amber = lit(0xffb474),
    safe = lit(0x75f4c7);
  const doors = [];
  k.section();
  surface("stone", -40, -0.1, -10.5, 14, 0.2, 9, 5);
  surface("plaster", -40, 3.59, -10.5, 14, 0.18, 9, 4);
  for (const [x, z, w, d] of plantWalls) {
    surface("stone", x, 1.75, z, w, 3.5, d, Math.max(w, d) / 2);
    for (const y of [0.17, 1.08, 3.22])
      box("iron", x, y, z, w + 0.042, 0.112, d + 0.042);
    box(steel, x, 0.56, z, w + 0.019, 0.91, d + 0.019);
  }
  for (const [x, z, side] of plantDoors) {
    const a = side ? half : 0;
    box("iron", x, 3.05, z, 2.17, 0.91, 0.44, a);
    for (const b of [-1, 1]) {
      const u = x + (side ? 0 : b),
        v = z + (side ? b : 0);
      box(steel, u, 1.31, v, 0.136, 2.62, 0.48, a);
      for (let j = 0; j < 6; j++)
        box(
          j % 2 ? 0x151a19 : 0xd59b40,
          u,
          0.25 + 0.184 * j,
          v,
          0.151,
          0.18,
          0.49,
          a,
        );
      const text = side
        ? b > 0
          ? "BOILER"
          : "WORKSHOP"
        : b < 0
          ? "GENERATOR"
          : x < -40
            ? "BOILER"
            : "WORKSHOP";
      label(
        text,
        x + (side ? 0.24 * b : 0),
        2.935,
        z + (side ? 0 : 0.24 * b),
        1.81,
        0.34,
        a + (b > 0 ? 0 : Math.PI),
        "#132325",
        "#c7ffde",
      );
      box(amber, u, 2.32, v, 0.15, 0.37, 0.5, a);
    }
    box("iron", x, 0.014, z, 1.84, 0.028, 0.48, a);
    box(safe, x, 0.031, z, 1.55, 0.008, 0.045, a);
    lamps.push([x, 2.38, z, red, 5]);
  }
  for (const x of [-45, -35]) {
    for (const z of [-8, -12.5]) {
      box("iron", x, 3.23, z, 2, 0.19, 0.47);
      box(k.fixture(0xc5ece6), x, 3.117, z, 1.82, 0.058, 0.31);
      lamps.push([x, 2.9, z, 0xbceafb, 17]);
    }
    for (const d of [-0.11, 0.11])
      box(0x272f2e, x + d, 0.014, -4.08, 0.08, 0.01, 3.61);
  }
  for (const z of [-10.5, -9.85, -11.15]) {
    for (const x of [-43.5, -36.5])
      tube(copper, x, 3.17, z, 0.15, 6.72, 0.15, 0, half);
  }
  for (let j = 0; j < 15; j++) {
    box(
      j % 2 ? 0xad843b : "iron",
      -41.82 + j * 0.26,
      0.013,
      2.98,
      0.247,
      0.022,
      0.18,
    );
    box(safe, -40.65 + j * 0.09, 0.014, -2.07, 0.072, 0.017, 0.034);
  }
  // Two pressure dials flank the main knife switch.
  for (const s of [-1, 1]) {
    const x = -40 + s * 1.337;
    for (let j = 0; j < 6; j++)
      box(
        j < 2 ? amber : steel,
        x,
        1.13 + j * 0.087,
        -3.753,
        0.087,
        0.054,
        0.057,
      );
    box("iron", x, 2.42, -4.47, 0.46, 0.12, 0.42);
    box(amber, x, 2.34, -4.47, 0.39, 0.05, 0.33);
  }
  lamps.push([-40, 2.17, -3.08, red, 6], [-40, 2.2, 4.89, red, 6]);
  label("LIFT", -40, 1.96, 5.45, 1.13, 0.3, Math.PI, "#102322", "#93ffd5");
  k.section();
  const [bx, bz] = boiler;
  k.shade(bx, bz, 3.46, 3.46);
  tube("iron", bx, 1.29, bz, 2.03, 2.48, 2.03);
  orb(copper, bx, 2.5, bz, 2.03, 0.78, 2.03);
  tube(copper, bx, 3.04, bz, 0.59, 1.01, 0.59);
  for (const y of [0.21, 0.83, 2.24, 2.52]) {
    tube(copper, bx, y, bz, 2.11, 0.118, 2.11);
    for (let j = 0; j < 18; j++)
      orb(
        "brass",
        bx + 1.06 * Math.cos(j * 0.349),
        y,
        bz + 1.06 * Math.sin(j * 0.349),
        0.056,
        0.064,
        0.056,
      );
  }
  for (const d of [-1, 1]) {
    tube("brass", bx + d * 0.67, 1.58, bz + 0.827, 0.109, 1.35, 0.109);
    for (const y of [1.03, 2.05])
      tube("iron", bx + d * 0.67, y, bz + 0.827, 0.163, 0.12, 0.163);
  }
  box("iron", bx, 0.59, bz + 1.019, 0.9, 0.45, 0.113);
  for (let j = -3; j <= 3; j++)
    box(amber, bx + j * 0.107, 0.59, bz + 1.08, 0.051, 0.29, 0.026);
  orb("brass", bx, 1.72, bz + 0.996, 0.64, 0.64, 0.191);
  orb(lit(0xffddab), bx, 1.72, bz + 1.061, 0.542, 0.542, 0.101);
  for (let j = -5; j <= 5; j++) {
    const a = j * 0.385;
    box(
      0x1a1c18,
      bx - 0.216 * Math.sin(a),
      1.72 + 0.216 * Math.cos(a),
      bz + 1.114,
      0.012,
      0.047,
      0.012,
      0,
      a,
    );
  }
  box(0x9b2920, bx + 0.067, 1.79, bz + 1.127, 0.021, 0.23, 0.018, 0, -0.76);
  label("B   /   02", bx, 1.17, bz + 1.068, 0.71, 0.21);
  lamps.push([bx, 1.58, bz + 1.52, red, 8]);
  k.section();
  const [tx, tz, w, d] = bench;
  box("wood", tx, 1.025, tz, w, 0.145, d);
  box("iron", tx, 0.32, tz, w - 0.1, 0.093, d - 0.1);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      box(steel, tx + a * 1.29, 0.48, tz + b * 0.59, 0.117, 0.96, 0.117);
  for (let j = 0; j < 5; j++) {
    box(steel, tx - 1.06 + j * 0.53, 0.606, tz, 0.49, 0.469, 1.23);
    box("brass", tx - 1.06 + j * 0.53, 0.714, tz + 0.63, 0.29, 0.056, 0.04);
  }
  box(0x832f25, tx + 0.62, 1.263, tz, 0.89, 0.33, 0.53);
  box("iron", tx + 0.62, 1.374, tz, 0.916, 0.048, 0.566);
  for (const s of [-1, 1])
    box("brass", tx + 0.62 + 0.29 * s, 1.35, tz + 0.29, 0.083, 0.145, 0.041);
  box("iron", tx + 0.62, 1.472, tz, 0.353, 0.092, 0.083);
  for (let j = 0; j < 4; j++) {
    const x = tx - 0.35 - 0.225 * j;
    box("iron", x, 1.131, tz, 0.063, 0.056, 0.53 - 0.05 * j);
    for (const s of [-1, 1])
      tube(0x9da39f, x, 1.137, tz + s * (0.262 - j * 0.025), 0.12, 0.062, 0.12);
  }
  label("MAINTENANCE", tx, 1.024, tz + 0.742, 1.36, 0.144);
  // Recessed sliding steel shutters with a real sight slot.
  for (const h of lockers) {
    const { x, z } = h;
    box("iron", x, 1.34, z - 1.22, 2.04, 2.68, 0.08);
    for (const edge of [-1, 1])
      box(steel, x + 0.976 * edge, 1.34, z - 0.69, 0.1, 2.68, 1.14);
    box("iron", x, 2.66, z - 0.69, 2.08, 0.14, 1.17);
    label("LOCKER", x, 2.46, z - 0.076, 1.03, 0.204);
    for (const side of [-1, 1]) {
      const group = new T.Group();
      k.mount(group, x + side * 0.47, 1.32, z - 0.17);
      doors.push({ group, x, side, id: "ward" + hiding.indexOf(h) });
      const panel = (color, u, y, v, w, h, d) => {
        const mesh = new T.Mesh(
          new T.BoxGeometry(w, h, d),
          new T.MeshStandardMaterial({ color, roughness: 0.55 }),
        );
        mesh.position.set(u, y, v);
        group.add(mesh);
      };
      for (const b of [-1, 1]) {
        panel(steel, 0, b * 0.72, 0.01, 0.921, 1.095, 0.083);
        panel(0x1d373b, b * 0.416, 0, 0.016, 0.085, 0.38, 0.091);
      }
      for (let j = -2; j <= 2; j++)
        panel(steel, 0, j * 0.072, 0.028, 0.779, 0.026, 0.063);
      panel(0xc8914a, -side * 0.347, -0.13, 0.127, 0.058, 0.277, 0.052);
      for (let j = 0; j < 4; j++)
        panel(0x162124, 0, -0.74 - j * 0.071, 0.059, 0.578, 0.035, 0.014);
    }
    lamps.push([x, 2.22, z + 0.51, red, 4]);
  }
  return (s) => {
    for (const d of doors)
      d.group.position.x =
        d.x + d.side * (0.47 + 0.49 * fixtureFraction(s, d.id));
  };
}
