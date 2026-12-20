import * as T from "three";
// All distances are relative to the fitted eye sockets in the original bind pose.
export function features(scene, bones, role, lite) {
  if (role === "Silencer") return;
  const eye = bones.EyeR.getWorldPosition(new T.Vector3());
  const skin = scene.getObjectByName("Skin").geometry,
    p = skin.attributes.position;
  const [cheek, chin, slope] = {
    Detective: [1, 0.9, -0.9],
    Hacker: [0.62, 0.45, 0.38],
    Journalist: [0.83, 0.54, 0.7],
    Insider: [0.95, 0.83, 0.41],
    Medic: [0.72, 0.55, -0.55],
  }[role];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i) - eye.y,
      z = p.getZ(i) - eye.z,
      u = Math.abs(x);
    if (y < -0.14 || y > 0.09 || z < -0.027) continue;
    const field = (a, b, w, h) =>
      Math.exp(-(((u - a) / w) ** 2 + ((y - b) / h) ** 2));
    const fade = T.MathUtils.smoothstep(z, -0.027, 0.005);
    const malar = field(eye.x + 0.013, -0.027, 0.021, 0.016) * cheek;
    const brow = field(0.03, 0.019, 0.029, 0.011);
    const jaw = field(0.036, -0.09, 0.03, 0.022) * chin;
    const lip = field(0.009, -0.073, 0.014, 0.006);
    const fold = field(0.016 - 0.28 * (y + 0.043), -0.052, 0.0045, 0.017);
    p.setXYZ(
      i,
      x +
        fade *
          (Math.sign(x) * (0.0016 * malar + 0.0019 * jaw) +
            0.0011 * slope * field(0, -0.04, 0.014, 0.013)),
      y + eye.y + fade * Math.sign(x) * slope * 0.00085 * brow,
      z +
        eye.z +
        fade *
          (0.0026 * malar +
            0.0019 * brow +
            0.0022 * jaw +
            0.0012 * lip -
            0.0012 * fold -
            0.0012 * field(0.04, -0.057, 0.016, 0.014)),
    );
  }
  p.needsUpdate = true;
  // Retain the original smooth normals on UV seams, with a partial normal update.
  const old = skin.attributes.normal.clone();
  skin.computeVertexNormals();
  const n = skin.attributes.normal,
    tmp = new T.Vector3(),
    orig = new T.Vector3();
  for (let i = 0; i < n.count; i++)
    if (p.getY(i) > eye.y - 0.14)
      n.setXYZ(
        i,
        ...tmp
          .fromBufferAttribute(n, i)
          .lerp(orig.fromBufferAttribute(old, i), 0.67)
          .normalize()
          .toArray(),
      );
    else n.setXYZ(i, old.getX(i), old.getY(i), old.getZ(i));
  const hair = scene.getObjectByName("Hair");
  const tint = {
    Journalist: 0x472b20,
    Detective: 0x2b1912,
    Insider: 0x271913,
    Hacker: 0x211712,
    Medic: 0x321c17,
  }[role];
  const verts = [],
    colors = [],
    idx = [],
    a = hair.geometry.attributes,
    indices = hair.geometry.index.array;
  let seed = 331;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const v = new T.Vector3(),
    normal = new T.Vector3(),
    root = new T.Vector3(),
    strand = new T.Vector3(),
    side = new T.Vector3();
  const local = bones.Head.matrixWorld.clone().invert();
  for (let j = 0; j < (lite ? 195 : 855); j++) {
    const k = 3 * Math.floor((rand() * indices.length) / 3);
    let u = rand(),
      w = rand();
    if (u + w > 1) {
      u = 1 - u;
      w = 1 - w;
    }
    normal.set(0, 0, 0);
    root.set(0, 0, 0);
    for (let h = 0; h < 3; h++) {
      const weight = [u, w, 1 - u - w][h];
      root.addScaledVector(
        v.fromBufferAttribute(a.position, indices[k + h]),
        weight,
      );
      normal.addScaledVector(
        v.fromBufferAttribute(a.normal, indices[k + h]),
        weight,
      );
    }
    normal.normalize();
    // Hair cards extend into transparent areas over the forehead. Keep roots above the visible hairline.
    if (
      role !== "Journalist" &&
      root.z > eye.z - 0.042 &&
      root.y < eye.y + (role === "Hacker" ? 0.067 : 0.056) &&
      Math.abs(root.x) < 0.079
    ) {
      j--;
      continue;
    }
    const top = T.MathUtils.smoothstep(normal.y, 0.13, 0.92);
    strand.set(
      (role === "Journalist" ? -0.7 : 0.24) + 0.22 * (rand() - 0.5),
      -0.9,
      -0.32 - top * 0.73,
    );
    strand.addScaledVector(normal, -normal.dot(strand)).normalize();
    side.crossVectors(normal, strand).normalize();
    const length =
        (role === "Journalist" ? 0.026 : 0.019) * (0.36 + 0.66 * rand()),
      width = 0.00021 + 0.00047 * rand(),
      h = 0.001 + rand() * 0.0023;
    const tone = new T.Color(tint).multiplyScalar(0.78 + rand() * 2.5);
    for (let l = 0; l < 4; l++) {
      const t = l / 3;
      for (const q of [-1, 1]) {
        v.copy(root)
          .addScaledVector(strand, length * t)
          .addScaledVector(normal, -0.00055 + h * Math.sin(2.38 * t))
          .addScaledVector(side, q * width * (1 - 0.97 * t))
          .applyMatrix4(local);
        verts.push(...v.toArray());
        colors.push(...tone.toArray());
      }
      const r = j * 8 + l * 2;
      if (l) idx.push(r - 2, r - 1, r, r, r - 1, r + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const strands = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.52,
      side: T.DoubleSide,
    }),
  );
  strands.name = "Strands";
  bones.Head.add(strands);
}
