import * as T from "three";
import { panels, opening, settees } from "../../shared/foyer.js";
import { travel } from "../../shared/stations.js";

function seating(k) {
  const { box, orb, shade } = k;
  for (const [x, z, w, d] of settees) {
    const back = Math.sign(x),
      leather = back > 0 ? 0x632634 : 0x20483f;
    shade(x, z, 1.48, 2.68);
    box("wood", x, 0.24, z, w, 0.18, d);
    box("brass", x, 0.315, z, w + 0.01, 0.023, d + 0.01);
    box(leather, x + back * 0.29, 0.72, z, 0.18, 0.84, d - 0.04);
    for (const s of [-1, 1]) {
      box(leather, x - back * 0.06, 0.433, z + s * 0.393, 0.67, 0.21, 0.764);
      orb(leather, x - back * 0.06, 0.525, z + s * 0.39, 0.66, 0.08, 0.76);
      box(leather, x, 0.556, z + s * 0.849, w, 0.474, 0.14);
      orb(leather, x, 0.775, z + s * 0.848, 0.816, 0.136, 0.167);
      for (const b of [-1, 1]) {
        box("wood", x + b * 0.308, 0.102, z + s * 0.796, 0.115, 0.204, 0.117);
        box("brass", x + b * 0.308, 0.058, z + s * 0.796, 0.118, 0.043, 0.121);
      }
    }
    for (let i = -3; i <= 3; i++)
      for (let j = 0; j < 2; j++) {
        orb(
          leather,
          x + back * 0.179,
          0.71 + 0.266 * j,
          z + i * 0.222,
          0.147,
          0.303,
          0.264,
        );
        orb(
          "brass",
          x + back * 0.114,
          0.83,
          z + i * 0.222,
          0.046,
          0.044,
          0.044,
        );
      }
    box("wood", x + back * 0.29, 1.143, z, 0.205, 0.07, d);
    box("brass", x + back * 0.29, 1.181, z, 0.185, 0.017, d);
  }
}
// Stepped Deco canopy, frosted glass and hanging brass rods above the desk.
function canopy(k) {
  const { tube, box, orb, fixture } = k;
  const warm = fixture(0xffcf86);
  for (const [r, y, h, c] of [
    [2.23, 3.401, 0.08, "wood"],
    [2.1, 3.35, 0.035, "brass"],
    [1.98, 3.3, 0.06, 0x21211f],
    [1.72, 3.24, 0.055, "brass"],
    [1.69, 3.09, 0.065, "brass"],
    [1.31, 2.83, 0.05, "brass"],
    [0.98, 2.73, 0.09, "brass"],
    [0.74, 2.672, 0.054, warm],
  ])
    tube(c, 0, y, -6.5, r, h, r);
  for (let n = 0; n < 24; n++) {
    const a = (n * Math.PI) / 12,
      x = Math.sin(a),
      z = Math.cos(a);
    box("brass", x * 0.82, 3.2, -6.5 + z * 0.82, 0.036, 0.205, 0.035, a);
    box(
      n % 3 ? warm : "brass",
      x * 0.683,
      2.977,
      -6.5 + z * 0.683,
      0.137,
      0.23,
      0.062,
      a,
    );
    if (!(n % 2))
      box(warm, x * 0.526, 2.804, -6.5 + z * 0.526, 0.219, 0.12, 0.05, a);
  }
  orb("brass", 0, 2.613, -6.5, 0.118, 0.14, 0.118);
  k.lamps.push([0, 2.46, -6.5, 0xffc886, 19]);
  for (const side of [-1, 1]) {
    for (const z of [-3.02, -8.74]) {
      box("brass", side * 2.032, 3.407, z, 3.71, 0.044, 0.046);
    }
    box("wood", side * 2.02, 3.403, -5.9, 0.17, 0.142, 7.9);
    box("brass", side * 2.019, 3.319, -5.9, 0.042, 0.038, 7.9);
  }
  // Three fixed faces show the same instant, with winter offsets.
  const border = new T.CylinderGeometry(0.214, 0.214, 0.055, 36);
  const face = new T.CylinderGeometry(0.182, 0.182, 0.02, 36);
  const enamel = new T.MeshLambertMaterial({ color: 0xf9e4b5 });
  for (const [i, name] of ["PARIS", "DUBAI", "TOKYO"].entries()) {
    const x = (i - 1) * 0.99,
      y = 3.079;
    for (const [geometry, m, z] of [
      [border, k.mat.brass, -9.445],
      [face, enamel, -9.41],
    ]) {
      const dial = new T.Mesh(geometry, m);
      dial.rotation.x = Math.PI / 2;
      k.mount(dial, x, y, z);
    }
    for (let n = 0; n < 12; n++) {
      const a = (n * Math.PI) / 6;
      box(
        "iron",
        x + 0.15 * Math.sin(a),
        y + 0.15 * Math.cos(a),
        -9.396,
        0.012,
        n % 3 ? 0.018 : 0.035,
        0.006,
        0,
        -a,
      );
    }
    for (const [a, l] of [
      [([1.25, 4.25, 9.25][i] * Math.PI) / 6, 0.103],
      [Math.PI / 2, 0.134],
    ]) {
      box(
        0x1d1618,
        x + (Math.sin(a) * l) / 2,
        y + (Math.cos(a) * l) / 2,
        -9.385,
        0.014,
        l,
        0.012,
        0,
        -a,
      );
    }
    orb("brass", x, y, -9.38, 0.03, 0.03, 0.03);
    k.label(name, x, 3.367, -9.432, 0.593, 0.142);
  }
}
function control(k, id, p) {
  const { x, y, z, nx } = p;
  const light = id === "gallery";
  const color = new T.MeshBasicMaterial({ color: 0xe7b674 });
  const cap = new T.Mesh(
    new T.CylinderGeometry(0.071, 0.071, 0.043, 24),
    color,
  );
  cap.name = id + " button";
  cap.rotation.z = Math.PI / 2;
  k.mount(cap, x - nx * 0.0215, y, z);
  for (const [dx, w, h, d, c] of [
    [0.141, 0.182, 0.34, 0.38, "wood"],
    [0.065, 0.035, 0.311, 0.34, "brass"],
    [0.045, 0.016, 0.279, 0.307, "iron"],
  ])
    k.box(c, x - nx * dx, y, z, w, h, d);
  k.tube("brass", x - nx * 0.039, y, z, 0.179, 0.02, 0.179, 0, Math.PI / 2);
  k.label(
    light ? "GALLERY" : "SHUTTER",
    x - nx * 0.028,
    y + 0.271,
    z,
    0.66,
    0.176,
    (nx * Math.PI) / 2,
  );
  k.label(
    light ? "15 SEC" : "8 SEC",
    x - nx * 0.028,
    y - 0.255,
    z,
    0.41,
    0.122,
    (nx * Math.PI) / 2,
  );
  return (s) => {
    const g = s.players.find((q) => q.gesture?.station === id)?.gesture;
    cap.position.x = x - nx * (0.0215 + 0.019 * travel(g));
    color.color.set(
      s.dark
        ? 0x463c31
        : light
          ? s.dim
            ? 0x6bc4da
            : 0xffd392
          : s.shutter?.waiting
            ? 0xffc351
            : s.shutter
              ? 0xd35241
              : 0x79e5aa,
    );
  };
}
export function house(k) {
  k.section();
  seating(k);
  canopy(k);
  const { x, z, width, height } = opening;
  for (const side of [-1, 1]) {
    k.box("wood", x, 1.26, z + side, 0.46, 2.52, 0.124);
    k.box("brass", x, 1.26, z + side * 0.935, 0.47, 2.52, 0.025);
    k.label(
      side === 1 ? "RECEPTION" : "SECURITY",
      x + side * 0.245,
      2.844,
      z,
      1.56,
      0.36,
      (side * Math.PI) / 2,
    );
  }
  k.box("wood", x, 3.012, z, 0.46, 0.988, 2.11);
  k.box("brass", x, height, z, 0.49, 0.065, 2.22);
  k.box("brass", x, 0.006, z, 0.28, 0.012, width);
  const buttons = Object.entries(panels).map(([id, p]) => control(k, id, p));
  const track = new T.Group();
  track.name = "Staff shutter";
  k.mount(track, x, height, z);
  const count = 14,
    dy = height / count;
  const slats = [];
  const slatGeo = new T.BoxGeometry(0.139, dy + 0.002, width - 0.08);
  const trimGeo = new T.BoxGeometry(0.156, 0.026, width - 0.08);
  for (let i = 0; i < count; i++) {
    const slat = new T.Mesh(slatGeo, k.mat.iron),
      trim = new T.Mesh(trimGeo, i % 3 === 0 ? k.mat.brass : k.mat.wood);
    slat.castShadow = !k.lite;
    slat.receiveShadow = true;
    slat.add(trim);
    trim.position.y = -dy * 0.392;
    track.add(slat);
    slats.push(slat);
  }
  return (s) => {
    for (const update of buttons) update(s);
    const travelY = (s.shutter?.drop || 0) * height;
    for (let i = 0; i < count; i++) {
      slats[i].visible = i * dy < travelY;
      slats[i].position.y = -travelY + (i + 0.5) * dy;
    }
  };
}
