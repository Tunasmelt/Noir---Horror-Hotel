import * as T from "three";
import { equipment } from "../../shared/serviceWing.js";
import { travel } from "../../shared/stations.js";

export function serviceWing(k) {
  const { box, tube, orb, label, fixture } = k;
  const half = Math.PI / 2;
  k.section();
  k.surface("tile", 15.4, -0.08, -16, 2.8, 0.16, 12, 3);
  k.surface("plaster", 15.4, 3.57, -16, 2.8, 0.14, 12, 3);
  for (const x of [14.74, 16.06]) {
    box("brass", x, 0.006, -16, 0.045, 0.012, 11.55);
    for (const z of [-11.4, -14.6, -17.8, -21])
      box("iron", x, 3.18, z, 0.12, 0.57, 0.1);
    box("iron", x, 2.92, -16, 0.14, 0.15, 11.69);
  }
  for (let i = 0; i < 4; i++) {
    const z = -11.6 - i * 2.86;
    box("iron", 15.4, 2.97, z, 1.58, 0.15, 0.42);
    box(fixture(0xffdfac), 15.4, 2.88, z, 1.38, 0.062, 0.28);
    k.lamps.push([15.4, 2.69, z, 0xffd599, 10]);
  }
  for (const y of [0.51, 1.27, 1.6, 2.55]) {
    box("iron", 16.46, y, -16, 0.16, 0.16, 11.6);
    for (let j = 0; j < 8; j++)
      box("brass", 16.46, y, -11 - j * 1.4, 0.206, 0.206, 0.095);
  }
  for (const z of [-12, -19.48]) {
    label(
      z === -12 ? "←   LAUNDRY" : "ARCADE   →",
      16.345,
      2.08,
      z,
      1.72,
      0.36,
      -half,
    );
  }
  label("LINEN    •    03", 15.4, 2.1, -21.77, 1.95, 0.45);
  label("KITCHEN", 7.5, 2.67, -0.19, 1.52, 0.32, Math.PI);
  label("SECURITY", 7.5, 2.67, 0.19, 1.52, 0.32);
  // The camera points along the passage. Keep its housing behind the lens.
  box("iron", 15.5, 2.49, -10.32, 0.37, 0.29, 0.315);
  tube("brass", 15.5, 3.01, -10.33, 0.055, 0.82, 0.055);
  orb(fixture(0xff5723), 15.39, 2.42, -10.49, 0.04, 0.04, 0.035);
  // Night watch switching rack, with separate status lamps.
  k.section();
  for (const z of [-5.89, -5.32, -4.755]) {
    box("iron", 12.67, 1.54, z, 0.08, 0.93, 0.51);
    for (let j = 0; j < 6; j++) {
      box("brass", 12.62, 1.72 + j * 0.041, z, 0.02, 0.013, 0.39);
      orb(
        fixture(j === 4 ? 0xd64b28 : 0x75efd0),
        12.61,
        1.58,
        z - 0.18 + j * 0.071,
        0.026,
        0.028,
        0.028,
      );
    }
  }
  label("CAM   03", 12.6, 1.85, -5.32, 0.61, 0.16, -half);
  // Copper extraction duct and fan behind the slatted guard.
  k.section();
  tube(0x985a38, 13, 3.24, 5.56, 0.84, 0.62, 0.84);
  box("iron", 12.52, 1.68, 4.62, 0.36, 1.22, 0.59);
  tube("iron", 12.318, 1.956, 4.62, 0.55, 0.098, 0.55, 0, half);
  for (let n = -2; n <= 2; n++)
    box("brass", 12.196, 1.956 + 0.074 * n, 4.62, 0.014, 0.017, 0.408);
  // A visible rotating impeller and washer paddle track authoritative time.
  const moving = {};
  for (const [id, p] of Object.entries(equipment)) {
    const { x, y, z } = p;
    box("iron", x + 0.12, y, z, 0.148, 0.29, 0.33);
    tube("brass", x + 0.059, y, z, 0.204, 0.041, 0.204, 0, half);
    const cap = new T.Mesh(
      new T.CylinderGeometry(0.071, 0.071, 0.046, 24),
      k.lit(0x63e9b3),
    );
    cap.rotation.z = half;
    cap.name = id + " switch";
    k.mount(cap, x + 0.023, y, z);
    label(
      id === "spin" ? "SPIN" : id === "hood" ? "EXTRACT" : "LINEN",
      x + 0.015,
      y + 0.227,
      z,
      0.594,
      0.142,
      -half,
    );
    moving[id] = { cap };
    if (id === "watch") continue;
    const fan = id === "hood",
      wheel = new T.Group();
    k.mount(wheel, fan ? 12.246 : 12.17, fan ? 1.956 : 0.637, z);
    moving[id].wheel = wheel;
    const material = new T.MeshStandardMaterial({
      color: fan ? 0xaa7150 : 0x97b0b7,
      metalness: 0.45,
      roughness: 0.42,
    });
    const geo = new T.BoxGeometry(
      0.034,
      fan ? 0.19 : 0.079,
      fan ? 0.062 : 0.19,
    );
    for (let j = 0; j < (fan ? 6 : 3); j++) {
      const a = (j * Math.PI * 2) / (fan ? 6 : 3);
      const blade = new T.Mesh(geo, material);
      blade.position.set(
        0,
        Math.cos(a) * (fan ? 0.125 : 0.29),
        Math.sin(a) * (fan ? 0.125 : 0.29),
      );
      blade.rotation.x = a;
      wheel.add(blade);
    }
  }
  return (s, reduced) => {
    for (const [id, { cap, wheel }] of Object.entries(moving)) {
      const g = s.players.find((p) => p.gesture?.station === id)?.gesture;
      cap.position.x = equipment[id].x + 0.023 + 0.018 * travel(g);
      const active =
        id === "watch" ? s.players.some((p) => p.camera === "linen") : s[id];
      cap.material.color.set(s.dark ? 0x392e2b : active ? 0xff6828 : 0x49ffd4);
      if (wheel && active && !reduced)
        wheel.rotation.x = -s[id] * (id === "spin" ? 5.4 : 8.1);
    }
  };
}
