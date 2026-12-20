import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Local origin at floor centre. X runs from headboard to foot.
export function bed(jade = false, lite = false, materials = {}) {
  const group = new T.Group();
  group.name = jade ? "Finch" : "Lark";
  const tint = jade ? 0x33625d : 0x803244;
  function finish(key, c) {
    const m =
      materials[key]?.clone() ??
      new T.MeshStandardMaterial({ roughness: key === "brass" ? 0.34 : 0.78 });
    m.color.setHex(
      materials[key] ? c : ({ wood: 0x6f4533, brass: 0xbc8b51 }[key] ?? c),
    );
    return m;
  }
  const wood = finish("wood", 0xffffff),
    gold = finish("brass", 0xffffff),
    cotton = finish("linen", 0xfff9f0),
    velvet = finish("linen", tint),
    seam = finish("linen", 0xd2ae77);
  const cloth = velvet.clone();
  cloth.side = T.DoubleSide;
  cloth.vertexColors = true;
  function add(name, g, m, x = 0, y = 0, z = 0) {
    const obj = new T.Mesh(g, m);
    obj.name = name;
    obj.position.set(x, y, z);
    obj.receiveShadow = true;
    obj.castShadow = true;
    group.add(obj);
    return obj;
  }
  const block = (name, m, x, y, z, w, h, d, r) =>
    add(name, new RoundedBoxGeometry(w, h, d, lite ? 1 : 2, r), m, x, y, z);
  block("Frame", wood, 0, 0.363, 0, 3.58, 0.224, 2.61, 0.041);
  block("Headboard", wood, -1.81, 0.845, 0, 0.23, 1.6, 2.94, 0.058);
  block("Crown", wood, -1.8, 1.63, 0, 0.27, 0.087, 2.97, 0.029);
  block("Inlay", gold, -1.658, 1.61, 0, 0.021, 0.023, 2.88, 0.009);
  block("Mattress", cotton, 0, 0.575, 0, 3.55, 0.25, 2.6, 0.069);
  for (let j = 0; j < 9; j++) {
    const z = (j - 4) * 0.303;
    block("Channel", velvet, -1.655, 1.137, z, 0.174, 0.872, 0.302, 0.086);
    if (!lite)
      for (const y of [1.05, 1.35])
        add("Stud", new T.SphereGeometry(0.021, 8, 6), gold, -1.572, y, z);
  }
  for (const s of [-1, 1]) {
    for (const x of [-1.59, 1.66])
      block("Foot", wood, x, 0.14, 1.19 * s, 0.14, 0.28, 0.14, 0.021);
    block("Post", wood, -1.705, 0.88, s * 1.403, 0.196, 1.6, 0.116, 0.029);
    add(
      "Finial",
      new T.SphereGeometry(0.073, 12, 8),
      gold,
      -1.705,
      1.7,
      s * 1.403,
    );
  }
  // Sample a continuous surface so the seam, folded linen and hem follow the fabric.
  function sheet(name, m, n, fn) {
    const g = new T.PlaneGeometry(2, 2, n, n),
      p = g.attributes.position;
    const colors = [];
    for (let i = 0; i < p.count; i++) {
      const [x, y, z, shade = 1] = fn(p.getX(i), -p.getY(i));
      p.setXYZ(i, x, y, z);
      colors.push(shade, shade, shade);
    }
    if (m.vertexColors)
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return add(name, g, m);
  }
  for (const s of [-1, 1]) {
    const pillow = (u, v, side) => {
      const puff = Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), 0.49);
      return [
        -1.2 + 0.427 * u * (1 - 0.08 * v ** 6) + s * v * 0.035,
        0.806 -
          u * 0.055 +
          side * (0.017 + puff * 0.132) +
          0.009 * Math.cos(22 * v + 3 * u) * u ** 4,
        s * 0.627 + 0.587 * v * (1 - 0.063 * u ** 6),
      ];
    };
    for (const side of [-1, 1])
      sheet("Pillow", cotton, lite ? 12 : 26, (u, v) =>
        pillow(u * side, v, side),
      );
    const pts = [];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 16; j++) {
        const v = j / 8 - 1;
        const [u, w] = [
          [v, -1],
          [1, v],
          [-v, 1],
          [-1, -v],
        ][i];
        pts.push(new T.Vector3(...pillow(u, w, 0)));
      }
    add(
      "Piping",
      new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 64, 0.019, 6, true),
      cotton,
    );
  }
  function drape(u, v, offset = 0) {
    const a = 0.625 + 1.52 * u + (0.048 * Math.sin(6 * v) * (1 - u)) / 2;
    const b = v * 1.661;
    const fx = Math.max(0, a - 1.696),
      fz = Math.max(0, Math.abs(b) - 1.212);
    const folds =
      0.024 * Math.sin(11 * a + 6 * b) +
      0.015 * Math.sin(19 * b - 4 * a) +
      0.011 * Math.cos(22 * a + 3 * Math.sin(6 * b));
    const hem = Math.hypot(fx, fz);
    const wrinkles = 0.018 * Math.sin(3 * b + 4 * a) + folds * (0.45 + hem);
    const x = a - fx + (0.197 + folds * 0.64) * Math.tanh(fx * 7);
    const z =
      b - Math.sign(v) * (fz - (0.188 + folds * 0.64) * Math.tanh(fz * 7));
    const y = 0.797 + offset + wrinkles - hem * Math.tanh(hem * 4) * 0.82;
    return [x, y, z, 0.95 + wrinkles * 3.9 - hem * 0.46];
  }
  sheet("Duvet", cloth, lite ? 24 : 60, drape);
  sheet("Fold", cotton, lite ? 16 : 42, (u, v) =>
    drape(-0.9 + u * 0.106, v, 0.024 + 0.026 * (1 - u * u)),
  );
  for (const u of [0.377, 0.406, 0.46])
    sheet("Woven band", seam, lite ? 24 : 60, (w, v) =>
      drape(u + w * (u === 0.406 ? 0.012 : 0.005), v, 0.012),
    );
  return group;
}
