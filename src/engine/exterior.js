import { relay, grounds } from "./sky.js";
import { returnLift } from "./service.js";
import * as T from "three";
export function courtyard(k) {
  k.section();
  const { box, surface, lit, tube, orb, lamps, shade, label } = k;
  surface("stone", 0, -0.108, 15, 14, 0.216, 10, 4);

  const green = lit(0x284b41),
    light = k.fixture(0xffca7d);
  for (const s of [-1, 1]) {
    surface("stone", 7 * s, 2.51, 15, 0.3, 5.02, 10, 4);
    for (let j = 0; j < 4; j++) {
      box("iron", s * 6.78, 2.86, 11.3 + j * 2.4, 0.2, 3.13, 1.57);
      for (let u = 0; u < 2; u++)
        for (let v = 0; v < 3; v++)
          box(
            j % 3 === 1 ? light : 0x26393f,
            s * 6.659,
            1.95 + v * 0.94,
            10.96 + j * 2.4 + u * 0.69,
            0.032,
            0.873,
            0.61,
          );
    }
    for (let j = 0; j < 4; j++) {
      const z = 11.3 + j * 2.4;
      box("marble", s * 6.722, 1.307, z, 0.41, 0.14, 1.861);
      box("stone", s * 6.747, 4.493, z, 0.36, 0.168, 1.867);
      box("brass", s * 6.566, 4.33, z, 0.064, 0.031, 1.687);
    }
    for (const side of [-1, 1]) {
      const x = 4 * s + side * 1.496;
      box("stone", x, 1.869, 19.611, 0.35, 3.738, 0.441);
      for (const y of [0.22, 3.17, 3.68])
        box("marble", x, y, 19.56, 0.442, 0.136, 0.49);
      box("brass", x, 1.718, 19.373, 0.046, 2.766, 0.047);
    }
    for (const z of [12.22, 17.67]) {
      const x = s * 5.91;
      tube("iron", x, 1.43, z, 0.098, 2.86, 0.098);
      tube("brass", x, 2.61, z, 0.37, 0.11, 0.37);
      orb(light, x, 2.92, z, 0.45, 0.61, 0.45);
      tube("iron", x, 3.26, z, 0.47, 0.088, 0.47);
      lamps.push([x, 2.74, z, 0xffc177, 19]);
    }
  }
  shade(0, 15, 5, 5);
  for (const [y, w, h, c] of [
    [0.15, 3.26, 0.3, "iron"],
    [0.38, 3, 0.38, 0x737478],
    [0.605, 3.18, 0.12, "iron"],
    [0.677, 2.87, 0.034, 0x274454],
    [1, 0.52, 0.9, 0x747371],
    [1.48, 1.71, 0.19, "iron"],
    [1.75, 0.235, 0.4, "brass"],
  ])
    tube(c, 0, y, 15, w, h, w);
  for (const y of [0.283, 0.578, 1.36, 1.576])
    tube("marble", 0, y, 15, y < 1 ? 3.218 : 1.55, 0.074, y < 1 ? 3.218 : 1.55);
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6,
      x = Math.cos(a),
      z = Math.sin(a);
    tube(0x597d8b, x * 0.813, 1.049, 15 + z * 0.813, 0.018, 0.719, 0.018);
    orb(0x5a8994, x * 0.813, 0.696, 15 + z * 0.813, 0.177, 0.011, 0.155);
    for (const side of [-1, 1])
      orb(
        j % 2 ? 0x8c5537 : 0x544129,
        side * (4.61 + 0.58 * Math.cos(a * 7)),
        0.011,
        15 + Math.sin(a) * 1.9,
        0.127,
        0.021,
        0.061,
        a,
      );
  }
  orb("brass", 0, 2, 15, 0.279, 0.279, 0.279);
  lamps.push([0, 1.15, 15, 0x79a9c7, 4]);
  label("HOLLOW HOTEL", 0, 2.96, 10.17, 3.5, 0.556);
  return grounds(k, green);
}
export function roof(k) {
  k.section();
  const { surface, box, tube, orb, label, lit, rnd, lamps, shade } = k;
  surface("stone", 40, -0.1, -2, 20, 0.2, 16, 4);
  returnLift(k, 40);
  box("iron", 40, 0.005, 0, 2.1, 0.01, 7.6);
  for (let j = 0; j < 56; j++)
    box(0x5f676a, 40, 0.015, -3.73 + j * 0.135, 2.08, 0.017, 0.059);
  for (const s of [-1, 1])
    box("brass", 40 + s * 1.016, 0.022, 0, 0.035, 0.019, 7.6);

  const red = lit(0xff4236);
  const windowLight = lit(0xe1ab70);
  for (let i = 0; i < 31; i++) {
    const a = (i * 6.283) / 31,
      r = 16 + rnd() * 4,
      h = rnd() * 12 + 1;
    const x = 40 + r * Math.sin(a),
      z = r * Math.cos(a);
    box(0x1c2535, x, h / 2 - 2.65, z, 3, h + 5.3, 3, a);
    for (let j = 0; j < Math.floor(h); j++)
      for (let u = -1; u <= 1; u++)
        if (rnd() < 0.26)
          box(
            windowLight,
            x - 1.51 * Math.sin(a) + u * 0.73 * Math.cos(a),
            j + 0.3,
            z - 1.51 * Math.cos(a) - u * 0.73 * Math.sin(a),
            0.35,
            0.4,
            0.024,
            a,
          );
  }
  for (const s of [-1, 1]) {
    box("iron", 40 + s * 10, 0.57, -2, 0.3, 1.14, 16);
    box("iron", 40, 0.57, s * 8 - 2, 20, 1.14, 0.3);
    const x = 40 + s * 4;
    box("iron", x, 0.79, 0, 2.6, 1.58, 2.65);
    for (let j = 0; j < 13; j++)
      box(0x676e70, x, 0.185 + j * 0.1, 1.34, 2.34, 0.048, 0.032);
    tube("iron", x, 1.69, 0, 1.87, 0.28, 1.87);
    tube(0x55271e, x, 1.96, 0, 0.14, 0.34, 0.14);
    orb(red, x, 2.18, 0, 0.19, 0.25, 0.19);
    tube("iron", 40 + s * 1.94, 3.83, -5.14, 0.105, 7.66, 0.105);
    orb(red, 40 + s * 1.94, 7.7, -5.14, 0.214, 0.219, 0.214);
    for (let j = 0; j < 8; j++)
      box("iron", 40 + s * 1.94, 3.39 + j * 0.5, -5.14, 1.056, 0.062, 0.058);
    lamps.push([x, 2.31, 0.38, 0xff4236, 7]);
  }
  box("iron", 40, 0.63, -5, 2.8, 1.26, 1.12);
  shade(40, -5, 4.64, 2.41);
  shade(42.6, -4.55, 1.88, 1.41);
  for (const s of [-1, 1]) {
    const x = 40 + s * 0.693;
    box(0x182029, x, 0.663, -4.427, 1.239, 0.982, 0.06);
    box("iron", x, 0.836, -4.386, 1.143, 0.49, 0.04);
    for (let j = 0; j < 9; j++)
      box(0x59616a, x, 0.246 + 0.035 * j, -4.379, 0.994, 0.014, 0.035);
    for (let j = 0; j < 6; j++) {
      const u = x - 0.435 + j * 0.174;
      box("brass", u, 0.821, -4.345, 0.026, 0.299, 0.036);
      box(
        j === 0 ? 0xb03935 : 0x95918a,
        u,
        0.821 + 0.09 * Math.sin(j * 0.89),
        -4.309,
        0.105,
        0.067,
        0.055,
      );
    }
    for (const y of [1.524, 2.156, 2.331, 2.389])
      tube("brass", 40 + s * 1.94, y, -5.14, 0.158, 0.041, 0.158);
    for (let j = 0; j < 8; j++)
      tube(
        "iron",
        40 + s * (1.09 + j * 0.108),
        1.36 + j * 0.092,
        -5.14,
        0.051,
        0.188 + j * 0.184,
        0.051,
      );
  }
  box("iron", 40, 1.73, -5, 1.85, 1.05, 0.72);
  const screen = lit(0x64bfee);
  box(screen, 40, 1.739, -4.615, 1.62, 0.79, 0.065);
  for (let j = 0; j < 32; j++) {
    const h = 0.05 + 0.11 * Math.sin(j * 1.12) ** 2;
    box(0x17456a, 39.263 + j * 0.0475, 1.39 + h / 2, -4.577, 0.028, h, 0.019);
    box(
      0x17456a,
      39.263 + j * 0.0475,
      2.061,
      -4.577,
      0.019,
      j % 4 ? 0.047 : 0.093,
      0.019,
    );
  }
  for (let j = 0; j < 11; j++)
    tube("brass", 39.05 + j * 0.19, 1.298, -4.59, 0.085, 0.089, 0.085);
  lamps.push([40, 1.99, -4.05, 0x83cbff, 13]);
  return relay(k, screen);
}
export function weather(scene, k) {
  const drops = new Float32Array(6 * 690),
    dust = new Float32Array(3 * 145);
  for (let j = 0; j < drops.length; j += 6) {
    const x = (k.rnd() - 0.5) * 15,
      y = k.rnd() * 8,
      z = (k.rnd() - 0.5) * 12;
    drops.set([x, y, z, x + 0.04, y - 0.26, z], j);
  }
  for (let j = 0; j < dust.length; j++) dust[j] = (k.rnd() - 0.5) * 7;
  function mesh(array, kind, mat) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(array, 3));
    const m = new kind(g, mat);
    scene.add(m);
    m.frustumCulled = false;
    return m;
  }
  const rain = mesh(
    drops,
    T.LineSegments,
    new T.LineBasicMaterial({
      color: 0xb7dcfc,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  const flecks = mesh(
    dust,
    T.Points,
    new T.PointsMaterial({
      color: 0xffdfa4,
      size: 0.016,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  return (p, t) => {
    const roof = p.x > 25,
      yard = p.z > 9.98;
    rain.visible = roof || yard;
    flecks.visible = !rain.visible;
    flecks.position.set(p.x, 1.5 + 0.18 * Math.sin(t), p.z);
    flecks.rotation.y = t * 0.04;
    if (!rain.visible) return;
    rain.scale.set(roof ? 1.36 : 0.92, 1, roof ? 1.36 : 0.83);
    rain.position.set(roof ? 40 : 0, 0, roof ? -2 : 15);
    for (let j = 1; j < drops.length; j += 6) {
      drops[j] = (8 + 8 * Math.abs(Math.sin(j * 12.45)) - ((t * 7) % 8)) % 8;
      drops[j + 3] = drops[j] - 0.26;
    }
    rain.geometry.attributes.position.needsUpdate = true;
  };
}
