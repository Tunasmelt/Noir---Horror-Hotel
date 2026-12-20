import * as T from "three";
import { banks, beds, opening } from "../../shared/sky.js";

export function relay(k, screen) {
  const { box, orb, tube, shade, label } = k;
  box("iron", 40, 0.012, -8, 16, 0.024, 1.5);
  for (let j = 0; j < 86; j++)
    box(0x54616a, 32.1 + j * 0.186, 0.028, -8, 0.06, 0.015, 1.44);
  for (const z of [-8.71, -7.29]) box("brass", 40, 0.036, z, 16, 0.018, 0.04);
  for (const x of banks) {
    shade(x, -3.8, 3, 5);
    box("iron", x, 0.94, -3.8, 1.65, 1.88, 3.6);
    box("marble", x, 1.9, -3.8, 1.72, 0.09, 3.68);
    for (const z of [-4.65, -2.95]) {
      tube("iron", x, 2, z, 1.34, 0.17, 1.34);
      for (let j = -5; j <= 5; j++)
        box("brass", x + j * 0.105, 2.1, z, 0.022, 0.025, 1.27 - j * j * 0.019);
      for (const side of [-1, 1]) {
        box(0x14191c, x + 0.83 * side, 0.95, z, 0.04, 1.52, 1.46);
        for (let i = 0; i < 12; i++)
          box("iron", x + 0.86 * side, 0.35 + i * 0.11, z, 0.07, 0.045, 1.44);
      }
    }
    label(
      x < 40 ? "WEST    /    01" : "EAST    /    02",
      x,
      1.29,
      -1.98,
      1.29,
      0.31,
    );
    for (const z of [-6.38, 1.8]) {
      tube("iron", x, 1.78, z, 0.09, 3.56, 0.09);
      orb(screen, x, 3.56, z, 0.22, 0.22, 0.22);
    }
  }
  for (const x of [38.06, 41.94]) {
    for (let j = 0; j < 6; j++)
      box(
        "iron",
        x,
        2.8 + j * 0.65,
        -5.14,
        0.065,
        0.92,
        0.064,
        0,
        j % 2 ? 0.78 : -0.78,
      );
  }
  return (s) => screen.color.set(s?.sent ? 0x52efb1 : 0x64bfee);
}

export function grounds(k, green) {
  const { box, orb, surface, label, shade } = k;
  const gold = k.fixture(0xfbd599),
    groups = [];
  surface("stone", 0, 2.52, 20, 5, 5.04, 0.3);
  surface("stone", 0, 4.15, 20, 14, 1.78, 0.3);
  surface("stone", 0, -0.12, 24, 14, 0.22, 8);
  surface("stone", 0, 3, 28, 16, 6, 0.3);
  surface("stone", 0, 7.6, 9.68, 15, 8, 0.66);
  for (let i = -3; i <= 3; i++) {
    const x = i * 2;
    for (const y of [5.4, 8.9]) {
      box("iron", x, y, 10.06, 1.43, 2.5, 0.18);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          box(
            (i + y * 10) % 3 === 0 ? gold : 0x213345,
            x + a * 0.315,
            y + b * 0.55,
            10.17,
            0.55,
            1.01,
            0.045,
          );
      box("marble", x, y - 1.29, 10.18, 1.7, 0.14, 0.5);
      box("brass", x, y - 0.65, 10.5, 1.67, 0.05, 0.05);
      for (let n = -4; n <= 4; n++)
        box("iron", x + n * 0.19, y - 0.96, 10.5, 0.036, 0.63, 0.036);
    }
  }
  for (const y of [3.84, 7.16, 11.3]) box("marble", 0, y, 10, 15, 0.22, 0.85);
  for (const x of beds) {
    shade(x, 15, 1.3, 3.65);
    box("stone", x, 0.32, 15, 0.7, 0.64, 2.6);
    box("brass", x, 0.6, 15, 0.73, 0.04, 2.63);
    box(0x201a12, x, 0.645, 15, 0.58, 0.04, 2.5);
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + j;
        orb(
          [0x314f39, 0x466047, 0x21372e][i % 3],
          x + 0.15 * Math.cos(a),
          0.87 + 0.11 * Math.sin(i),
          14 + j * 0.4 + 0.15 * Math.sin(a),
          0.115,
          0.72,
          0.085,
          a,
          -0.38 - i * 0.096,
        );
      }
  }
  for (const d of [-1, 1]) {
    surface("stone", d * 6.25, 2.52, 20, 1.5, 5.04, 0.3);
    surface("stone", d * 6.87, 3, 24, 0.3, 6, 8);
    surface("stone", d * 7, 7.85, 15, 0.3, 5.7, 10);
    for (let i = 0; i < 4; i++) {
      box("iron", d * 6.8, 7.62, 11.3 + i * 2.4, 0.16, 3.6, 1.68);
      for (let j = 0; j < 3; j++)
        box(
          i === 2 ? gold : 0x364047,
          d * 6.7,
          6.57 + j,
          11.3 + i * 2.4,
          0.08,
          0.88,
          1.42,
        );
    }
    const x = d * 4;
    // Hooded tungsten light above each threshold for silhouette separation.
    box("iron", x, 3.92, 19.23, 1.39, 0.19, 0.56);
    box(gold, x, 3.804, 19.12, 1.12, 0.056, 0.23);
    k.lamps.push([x, 3.61, 18.91, 0xffc887, 13]);

    for (const y of [1, 3, 5])
      for (let i = -1; i <= 1; i++)
        box(gold, x + i * 1.4, y, 27.8, 0.76, 1.2, 0.06);
    for (const offset of [-1, 1])
      box(green, x + offset * 1.23, 1.51, 20.19, 0.068, 2.98, 0.06);
    box("iron", x, 3.39, 19.52, 3, 0.85, 0.47);
    label(
      d < 0 ? "WEST EXIT" : "EAST EXIT",
      x,
      3.38,
      19.25,
      2.42,
      0.49,
      Math.PI,
      "#11332c",
      "#f3e4bc",
    );
    const g = new T.Group();
    k.mount(g, x, 0, 19.51);
    groups.push(g);
    const bar = (m, u, y, w, h) => {
      const o = new T.Mesh(new T.BoxGeometry(w, h, 0.105), k.mat[m]);
      o.position.set(u, y, 0);
      g.add(o);
    };
    for (let j = -5; j <= 5; j++)
      bar(j % 2 ? "iron" : "brass", j * 0.227, 1.59, 0.057, 3.16);
    for (const y of [0.12, 0.42, 2.56, 2.95]) bar("iron", 0, y, 2.65, 0.079);
    box(green, x, 3.01, 19.24, 2.59, 0.052, 0.06);
  }
  return (s, reduced) => {
    const f = reduced && s?.sent ? 1 : opening(s);
    for (const g of groups) g.position.y = -3.26 * f;
    green.color.set(s?.sent ? 0x50ffac : 0xcf4827);
  };
}
export function wet(k, roof) {
  const patches = roof
    ? [
        [33, 1],
        [37, -3],
        [44, -6.5],
        [46.5, 2],
        [40, 4.6],
      ]
    : [
        [-4.5, 14],
        [4.5, 16],
        [2, 12],
        [-1, 18],
      ];
  const water = new T.MeshPhongMaterial({
    color: 0x374959,
    specular: 0xb8ddff,
    shininess: 42,
  });
  const rings = new T.InstancedMesh(
    new T.RingGeometry(0.94, 1, 20),
    new T.MeshBasicMaterial({
      color: 0x95bade,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    patches.length * 4,
  );
  rings.frustumCulled = false; // Animated instances have no fixed bounds.
  k.mount(rings, 0, 0, 0);
  const o = new T.Object3D();
  o.rotation.x = -Math.PI / 2;
  for (const [x, z] of patches) {
    for (let i = 0; i < 4; i++)
      k.orb(
        water,
        x + 0.34 * Math.cos(i * 2),
        0.003,
        z + 0.52 * Math.sin(i * 2),
        1.08,
        0.012,
        1.2,
        i,
      );
  }
  return (t, reduced) => {
    rings.visible = !reduced;
    if (reduced) return;
    for (let i = 0; i < rings.count; i++) {
      const [x, z] = patches[i >> 2];
      o.position.set(
        x + 0.31 * Math.cos(i * 2),
        0.011,
        z + 0.48 * Math.sin(i * 2),
      );
      o.scale.setScalar(0.01 + 0.2 * ((t * 1.7 + i * 0.618) % 1));
      o.updateMatrix();
      rings.setMatrixAt(i, o.matrix);
    }
    rings.instanceMatrix.needsUpdate = true;
  };
}
