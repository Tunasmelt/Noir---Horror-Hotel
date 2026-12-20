import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { placements } from "../../shared/placements.js";

// One vertex-coloured draw per model. The GLB exporter uses the same builder.
const gold = 0xbb8b46,
  edge = 0xeac785,
  dark = 0x201c1a,
  brass = 0x876134,
  cream = 0xeadbbb,
  wine = 0x672f30,
  green = 0x284941,
  wood = 0x754634,
  black = 0x151b20,
  steel = 0x798588;
export function prop(name, lite = false, section = "complete") {
  const parts = [],
    N = lite ? 12 : 24;
  function add(g, c, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (g.index) g = g.toNonIndexed();
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(x, y, z);
    const n = g.attributes.position.count,
      a = new Float32Array(n * 3),
      color = new T.Color(c);
    // A continuous object-space patina keeps shared edges free of colour cracks.
    const p = g.attributes.position,
      normal = g.attributes.normal;
    for (let i = 0; i < n; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const wear = Math.sin(x * 82 + z * 53) * Math.sin(y * 168 + z * 41);
      const shade =
        0.91 +
        0.095 * normal.getY(i) +
        0.081 * wear -
        0.16 * Math.exp(-Math.max(y, 0) * 38);
      a.set([shade * color.r, shade * color.g, shade * color.b], i * 3);
    }
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  const box = (c, x, y, z, w, h, d, r = 0, a = 0) =>
    add(
      r && !lite
        ? new RoundedBoxGeometry(w, h, d, 1, r)
        : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      0,
      a,
    );
  const cyl = (c, x, y, z, r, h, front = false) =>
    add(
      new T.CylinderGeometry(r, r, h, N),
      c,
      x,
      y,
      z,
      front ? Math.PI / 2 : 0,
    );
  const ring = (c, x, y, z, r, t, flat = false) =>
    add(new T.TorusGeometry(r, t, 6, N), c, x, y, z, flat ? Math.PI / 2 : 0);
  const lathe = (c, profile, x = 0, z = 0) =>
    add(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        N,
      ),
      c,
      x,
      0,
      z,
    );
  const wire = (c, points, r) =>
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a))),
        N,
        r,
        7,
      ),
      c,
      0,
      0,
      0,
    );
  const both = [-1, 1];
  if (name === "case") {
    box(wood, 0, 0.227, 0, 0.814, 0.445, 0.396, 0.052);
    box(0x482921, 0, 0.234, 0.169, 0.8, 0.423, 0.084, 0.038);
    for (const i of both) {
      box(dark, 0.258 * i, 0.231, 0, 0.068, 0.456, 0.426, 0.015);
      box(gold, 0.258 * i, 0.284, 0.219, 0.09, 0.078, 0.018, 0.009);
      box(dark, 0.258 * i, 0.284, 0.231, 0.049, 0.047, 0.008);
      box(edge, 0.258 * i, 0.284, 0.237, 0.014, 0.052, 0.009);
      for (const j of both)
        for (const k of both)
          box(
            brass,
            0.364 * i,
            0.227 + 0.185 * j,
            0.158 * k,
            0.099,
            0.087,
            0.1,
            0.023,
          );
      for (let j = 0; j < 6; j++)
        cyl(edge, 0.258 * i, 0.044 + 0.058 * j, 0.215, 0.006, 0.012, true);
    }
    // A folded leather handle leaves the packing straps as the support plane.
    for (const i of both) {
      box(brass, 0.133 * i, 0.409, 0.216, 0.049, 0.043, 0.018, 0.006);
      cyl(edge, 0.133 * i, 0.409, 0.232, 0.009, 0.016, true);
      if (!lite) {
        for (let j = 0; j < 19; j++)
          for (const sign of both)
            box(
              0xb79566,
              0.258 * i + 0.024 * sign,
              0.031 + 0.021 * j,
              0.214,
              0.002,
              0.011,
              0.003,
            );
        box(0x40231e, 0.396 * i, 0.223, 0.129, 0.028, 0.348, 0.012);
        box(brass, 0.41 * i, 0.223, 0.129, 0.017, 0.058, 0.042, 0.003);
      }
    }
    wire(
      dark,
      [
        [-0.133, 0.409, 0.232],
        [-0.112, 0.364, 0.244],
        [0, 0.354, 0.243],
        [0.112, 0.364, 0.244],
        [0.133, 0.409, 0.232],
      ],
      0.014,
    );
    box(0x4c3026, 0, 0.354, 0.244, 0.177, 0.033, 0.033, 0.012);
    box(dark, 0, 0.3, 0.23, 0.069, 0.035, 0.011, 0.004);
    cyl(gold, 0, 0.305, 0.237, 0.013, 0.009, true);
    box(black, 0, 0.298, 0.243, 0.006, 0.016, 0.003);
    box(wine, 0.125, 0.227, 0.227, 0.118, 0.023, 0.004);
    if (!lite) {
      cyl(gold, 0.125, 0.244, 0.228, 0.007, 0.007, true);
      wire(
        brass,
        [
          [0.125, 0.244, 0.229],
          [0.148, 0.29, 0.252],
          [0.133, 0.41, 0.23],
        ],
        0.002,
      );
    }
    box(gold, 0, 0.299, 0.218, 0.137, 0.068, 0.014, 0.005);
    box(cream, 0.125, 0.177, 0.221, 0.118, 0.157, 0.008);
    for (let i = 0; i < 4; i++)
      box(wood, 0.125, 0.15 + i * 0.02, 0.227, 0.075, 0.005, 0.005);
  } else if (name === "bell") {
    lathe(dark, [
      [0, 0],
      [0.13, 0],
      [0.137, 0.012],
      [0.128, 0.032],
      [0.1, 0.041],
      [0, 0.041],
    ]);
    lathe(gold, [
      [0.115, 0.046],
      [0.114, 0.074],
      [0.103, 0.104],
      [0.083, 0.13],
      [0.043, 0.147],
      [0, 0.151],
    ]);
    ring(edge, 0, 0.05, 0, 0.114, 0.005, true);
    cyl(brass, 0, 0.165, 0, 0.011, 0.043);
    cyl(edge, 0, 0.19, 0, 0.035, 0.014);
  } else if (name === "telephone") {
    box(black, 0, 0.059, 0, 0.439, 0.117, 0.31, 0.04);
    box(dark, 0, 0.115, -0.078, 0.38, 0.12, 0.144, 0.034);
    cyl(gold, 0, 0.119, 0.048, 0.102, 0.021);
    ring(edge, 0, 0.134, 0.048, 0.092, 0.006, true);
    cyl(cream, 0, 0.137, 0.048, 0.041, 0.01);
    for (let j = 0; j < 10; j++)
      cyl(
        dark,
        0.071 * Math.sin(0.54 * j),
        0.133,
        0.048 + 0.071 * Math.cos(0.54 * j),
        0.013,
        0.014,
      );
    for (const side of both) {
      box(brass, side * 0.121, 0.176, -0.08, 0.019, 0.079, 0.099, 0.008);
      box(black, side * 0.121, 0.208, -0.08, 0.028, 0.019, 0.09, 0.007);
      cyl(gold, side * 0.175, 0.117, 0.073, 0.009, 0.008);
    }
    if (section === "receiver") parts.splice(0).forEach((g) => g.dispose());
    if (section !== "base") {
      wire(
        black,
        [
          [-0.184, 0.207, -0.08],
          [-0.116, 0.243, -0.08],
          [0.116, 0.243, -0.08],
          [0.184, 0.207, -0.08],
        ],
        0.036,
      );
      for (const i of both) {
        cyl(black, 0.182 * i, 0.182, -0.08, 0.067, 0.083);
        cyl(gold, 0.182 * i, 0.166, -0.08, 0.069, 0.009);
      }
      for (const i of both) {
        cyl(brass, 0.182 * i, 0.143, -0.08, 0.048, 0.007);
        cyl(dark, 0.182 * i, 0.138, -0.08, 0.038, 0.006);
        if (!lite)
          for (let j = 0; j < 8; j++)
            cyl(
              steel,
              0.182 * i + 0.025 * Math.cos((j * Math.PI) / 4),
              0.134,
              -0.08 + 0.025 * Math.sin((j * Math.PI) / 4),
              0.003,
              0.003,
            );
        ring(brass, 0.182 * i, 0.215, -0.08, 0.058, 0.003, true);
      }
    }
    if (section === "complete") {
      wire(
        dark,
        [
          [-0.2, 0.19, -0.08],
          [-0.274, 0.12, -0.04],
          [-0.273, 0.016, 0.116],
          [-0.212, 0.045, 0.09],
        ],
        0.009,
      );
    }
  } else if (name === "key") {
    ring(gold, -0.063, 0.009, 0, 0.034, 0.008, true);
    box(edge, 0.027, 0.009, 0, 0.12, 0.014, 0.015);
    for (const x of [0.05, 0.075])
      box(gold, x, 0.009, 0.017, 0.012, 0.014, 0.031);
    box(green, -0.143, 0.009, 0, 0.09, 0.016, 0.061, 0.007);
    box(gold, -0.143, 0.019, 0, 0.053, 0.003, 0.024);
  } else if (name === "books") {
    for (let j = 0; j < 4; j++) {
      const y = 0.027 + 0.059 * j,
        a = j * 0.14;
      if (!lite)
        for (const x of [-0.161, -0.148, 0.148, 0.161])
          box(
            gold,
            x * Math.cos(a) + 0.139 * Math.sin(a),
            y,
            0.139 * Math.cos(a) - x * Math.sin(a),
            0.005,
            0.047,
            0.003,
            0,
            a,
          );
      box(cream, 0, y, 0, 0.367, 0.051, 0.256, 0, a);
      for (const i of both)
        box(
          [wine, dark, green, wood][j],
          0,
          y + i * 0.026,
          0,
          0.38,
          0.007,
          0.27,
          0,
          a,
        );
      box(
        [wine, dark, green, wood][j],
        0.127 * Math.sin(a),
        y,
        0.127 * Math.cos(a),
        0.38,
        0.059,
        0.023,
        0.005,
        a,
      );
    }
  } else if (name === "clock" || name === "gauge") {
    const watch = name === "clock",
      y = 0.186;
    cyl(watch ? wood : black, 0, y, 0, 0.18, 0.135, true);
    cyl(cream, 0, y, 0.073, 0.153, 0.011, true);
    ring(gold, 0, y, 0.079, 0.162, 0.016);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      add(
        new T.BoxGeometry(i % 2 ? 0.004 : 0.01, i % 2 ? 0.013 : 0.028, 0.003),
        dark,
        0.125 * Math.sin(a),
        y + 0.125 * Math.cos(a),
        0.081,
        0,
        0,
        -a,
      );
    }
    add(
      new T.BoxGeometry(0.009, 0.119, 0.008),
      wine,
      0.026,
      y + 0.052,
      0.087,
      0,
      0,
      -0.46,
    );
    if (watch) {
      add(
        new T.BoxGeometry(0.012, 0.09, 0.008),
        black,
        -0.036,
        y + 0.026,
        0.087,
        0,
        0,
        0.96,
      );
      box(wood, 0, 0.024, 0, 0.395, 0.048, 0.191, 0.014);
      box(gold, 0, 0.043, 0, 0.378, 0.007, 0.19);
    }
    cyl(brass, 0, y, 0.093, 0.014, 0.014, true);
  } else if (name === "bottle") {
    lathe(green, [
      [0, 0],
      [0.066, 0],
      [0.068, 0.024],
      [0.068, 0.232],
      [0.057, 0.257],
      [0.028, 0.28],
      [0.024, 0.381],
      [0, 0.381],
    ]);
    cyl(cream, 0, 0.138, 0, 0.069, 0.116);
    cyl(wine, 0, 0.377, 0, 0.029, 0.049);
    cyl(gold, 0, 0.347, 0, 0.027, 0.01);
    cyl(wine, 0, 0.15, 0.067, 0.026, 0.009, true);
  } else if (name === "cup") {
    lathe(cream, [
      [0, 0.003],
      [0.055, 0.003],
      [0.099, 0.023],
      [0.102, 0.029],
      [0.065, 0.018],
      [0.037, 0.017],
      [0.062, 0.106],
      [0.054, 0.106],
      [0.048, 0.075],
      [0, 0.075],
    ]);
    ring(gold, 0, 0.105, 0, 0.058, 0.003, true);
    cyl(wood, 0, 0.08, 0, 0.053, 0.005);
    ring(cream, 0.064, 0.068, 0, 0.031, 0.007);
  } else if (name === "cloche") {
    lathe(steel, [
      [0, 0],
      [0.228, 0.006],
      [0.235, 0.025],
      [0.206, 0.034],
      [0.201, 0.078],
      [0.18, 0.125],
      [0.141, 0.171],
      [0.09, 0.196],
      [0, 0.21],
    ]);
    ring(gold, 0, 0.03, 0, 0.214, 0.007, true);
    cyl(brass, 0, 0.219, 0, 0.017, 0.037);
    cyl(edge, 0, 0.242, 0, 0.036, 0.015);
  } else if (name === "recorder") {
    box(wood, 0, 0.178, 0, 0.532, 0.356, 0.245, 0.026);
    box(steel, 0, 0.18, 0.123, 0.495, 0.324, 0.024, 0.014);
    for (const i of both) {
      cyl(black, i * 0.121, 0.222, 0.143, 0.108, 0.032, true);
      ring(gold, i * 0.121, 0.222, 0.16, 0.09, 0.007);
      for (let j = 0; j < 3; j++) {
        let a = 2.094 * j;
        add(
          new T.BoxGeometry(0.02, 0.087, 0.01),
          steel,
          i * 0.121 + 0.046 * Math.sin(a),
          0.222 + 0.046 * Math.cos(a),
          0.164,
          0,
          0,
          -a,
        );
      }
      cyl(edge, i * 0.121, 0.222, 0.174, 0.017, 0.014, true);
    }
    for (let j = 0; j < 6; j++)
      box(
        j === 0 ? wine : cream,
        -0.15 + 0.059 * j,
        0.064,
        0.146,
        0.044,
        0.024,
        0.036,
      );
  } else if (name === "crate") {
    // Recessed core, six seasoned boards, real lid gaps and return rails.
    box(0x281c19, 0, 0.326, 0, 0.95, 0.638, 0.598, 0.009);
    const timber = [0x79503b, 0x916447, 0x744732, 0x8b5b40, 0x684333, 0x875b42];
    for (let j = 0; j < 6; j++) {
      const y = 0.055 + j * 0.109;
      for (const side of both) {
        box(timber[j], 0, y, 0.304 * side, 0.956, 0.104, 0.017, 0.003);
        box(timber[5 - j], side * 0.482, y, 0, 0.014, 0.104, 0.624, 0.002);
      }
      box(
        timber[(j + 2) % 6],
        0,
        0.647,
        -0.26 + j * 0.104,
        0.974,
        0.018,
        0.1,
        0.003,
      );
      if (!lite)
        for (let k = 0; k < 10; k++) {
          const len = 0.035 + 0.12 * Math.abs(Math.cos(k * 13 + j));
          const x = 0.37 * Math.sin(j * 18 + k * 27);
          const tone = k % 3 ? 0x63412f : 0xb78455;
          box(
            tone,
            x,
            y + 0.04 * Math.sin(k * 17 + j),
            0.3126,
            len,
            0.0016,
            0.0006,
          );
          box(
            tone,
            -x,
            0.6561,
            -0.26 + j * 0.104 + 0.036 * Math.cos(k * 23 + j),
            len,
            0.0004,
            0.0017,
          );
        }
    }
    for (const i of both) {
      box(0x362c25, 0.456 * i, 0.326, 0, 0.063, 0.553, 0.64, 0.008);
      for (const j of both) {
        cyl(brass, 0.162 * i, 0.34, 0.324, 0.034, 0.034, true);
        box(
          steel,
          0.34 * i,
          0.436 + 0.043 * j,
          0.344,
          0.12,
          0.013,
          0.025,
          0.004,
        );
        if (!lite)
          for (const z of [-0.28, -0.13, 0.13, 0.28])
            cyl(edge, 0.34 * i, 0.66, z, 0.008, 0.004);
      }
      if (!lite)
        for (let j = 0; j < 6; j++)
          cyl(steel, 0.456 * i, 0.055 + j * 0.109, 0.321, 0.006, 0.008, true);
    }
    box(black, 0, 0.532, 0.315, 0.239, 0.112, 0.009, 0.008);
    box(brass, 0, 0.532, 0.32, 0.221, 0.096, 0.003);
    box(0x352920, 0, 0.532, 0.322, 0.21, 0.083, 0.002);
    for (const i of both) {
      box(edge, 0.074 * i, 0.532, 0.324, 0.014, 0.057, 0.003);
      box(edge, 0.044 * i, 0.532, 0.324, 0.014, 0.057, 0.003);
      box(edge, 0.059 * i, 0.532, 0.324, 0.02, 0.009, 0.003);
    }
    for (let i = 0; i < 4; i++)
      add(
        new T.BoxGeometry(0.036, 0.004, 0.004),
        gold,
        0,
        0.532,
        0.324,
        0,
        0,
        (Math.PI * (i + 0.5)) / 4,
      );
    for (const i of both) {
      box(brass, i * 0.34, 0.33, 0, 0.066, 0.658, 0.65, 0.012);
      box(black, i * 0.34, 0.36, 0.332, 0.11, 0.14, 0.021);
      box(gold, i * 0.34, 0.36, 0.35, 0.062, 0.099, 0.024);
      for (const j of both)
        box(dark, i * 0.46, 0.33 + 0.28 * j, 0, 0.08, 0.093, 0.66, 0.016);
    }
    box(dark, 0, 0.435, 0.324, 0.978, 0.023, 0.015);
    wire(
      black,
      [
        [-0.16, 0.34, 0.329],
        [-0.137, 0.27, 0.365],
        [0.137, 0.27, 0.365],
        [0.16, 0.34, 0.329],
      ],
      0.02,
    );
  } else if (name === "urn") {
    lathe(steel, [
      [0, 0],
      [0.29, 0.005],
      [0.29, 0.083],
      [0.154, 0.147],
      [0.1, 0.33],
      [0.28, 0.475],
      [0.36, 0.74],
      [0.355, 0.814],
      [0.38, 0.86],
      [0.314, 0.86],
      [0.294, 0.78],
      [0, 0.78],
    ]);
    for (const i of [0.12, 0.32, 0.765, 0.83])
      ring(
        brass,
        0,
        i,
        0,
        i < 0.15 ? 0.22 : i < 0.4 ? 0.11 : 0.354,
        0.021,
        true,
      );
    cyl(dark, 0, 0.783, 0, 0.295, 0.01);
    for (let j = 0; j < 15; j++) {
      const a = j * 2.4;
      const leaf = new T.SphereGeometry(1, 8, 5);
      leaf.scale(0.054, 0.21 + 0.065 * Math.sin(j), 0.028);
      add(
        leaf,
        j % 2 ? 0x425843 : 0x253e31,
        0.156 * Math.cos(a),
        0.946 + 0.05 * Math.sin(j),
        0.156 * Math.sin(a),
        -0.6,
        -a,
        0.4,
      );
    }
  } else if (name === "cell") {
    box(black, 0, 0.108, 0, 0.185, 0.216, 0.108, 0.018);
    box(0x57bcb0, 0, 0.103, 0, 0.19, 0.133, 0.112, 0.009);
    for (const i of both) {
      cyl(gold, 0.049 * i, 0.223, 0, 0.026, 0.031);
      box(edge, 0, 0.105 + 0.064 * i, 0, 0.191, 0.009, 0.114);
    }
    box(cream, -0.039, 0.105, 0.059, 0.045, 0.01, 0.006);
    box(cream, -0.039, 0.105, 0.059, 0.01, 0.045, 0.006);
    box(cream, 0.039, 0.105, 0.059, 0.044, 0.01, 0.006);
  } else throw Error("Unknown model " + name);
  if (!lite) {
    if (name === "cell") {
      for (const i of both) {
        ring(edge, 0.049 * i, 0.231, 0, 0.026, 0.002, true);
        for (const j of both)
          cyl(brass, 0.073 * i, 0.105 + 0.082 * j, 0.054, 0.005, 0.004, true);
      }
      for (const i of both) {
        cyl(dark, 0.049 * i, 0.217, 0, 0.034, 0.005);
        cyl(brass, 0.049 * i, 0.239, 0, 0.019, 0.002);
        box(steel, 0.049 * i, 0.2401, 0, 0.019, 0.0009, 0.003);
        for (let j = 0; j < 5; j++)
          box(
            0x403e36,
            0.092 * i,
            0.191,
            0.014 * j - 0.028,
            0.002,
            0.021,
            0.004,
          );
      }
      for (let j = 0; j < 13; j++)
        box(green, -0.06 + 0.01 * j, 0.059, 0.056, 0.006, 0.009, 0.002);
      box(dark, 0, 0.105, 0.056, 0.003, 0.071, 0.002);
    }
    if (name === "bell") ring(brass, 0, 0.069, 0, 0.114, 0.002, true);
    if (name === "cloche") ring(steel, 0, 0.048, 0, 0.205, 0.005, true);
    if (name === "bottle") {
      for (const y of [0.086, 0.19]) cyl(gold, 0, y, 0, 0.0695, 0.005);
      ring(gold, 0, 0.15, 0.072, 0.023, 0.002);
    }
    if (name === "cup") ring(gold, 0, 0.027, 0, 0.099, 0.002, true);
    if (name === "key") ring(brass, -0.099, 0.017, 0, 0.013, 0.003, true);
    if (name === "clock" || name === "gauge") {
      ring(brass, 0, 0.186, 0.08, 0.103, 0.0015);
      for (let j = 0; j < 60; j++) {
        const t = (j * Math.PI) / 30;
        box(
          name === "gauge" && j < 10 ? wine : brass,
          0.144 * Math.sin(t),
          0.186 + 0.144 * Math.cos(t),
          0.08,
          0.004,
          0.004,
          0.004,
        );
      }
    }
    if (["recorder", "crate", "case"].includes(name))
      for (const i of both)
        for (const j of both) {
          const [x, y, z, h] =
            name === "recorder"
              ? [0.232, 0.18, 0.137, 0.133]
              : name === "crate"
                ? [0.46, 0.33, 0.331, 0.28]
                : [0.364, 0.227, 0.211, 0.185];
          cyl(edge, x * i, y + h * j, z, 0.008, 0.005, true);
          box(dark, x * i, y + h * j, z + 0.003, 0.009, 0.002, 0.002);
        }
    if (name === "telephone" && section !== "receiver")
      ring(brass, 0, 0.143, 0.048, 0.032, 0.002, true);
    if (name === "urn") ring(gold, 0, 0.147, 0, 0.155, 0.009, true);
  }
  const mesh = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.48,
      metalness: 0.21,
    }),
  );
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parts.forEach((g) => g.dispose());
  return mesh;
}
export function furnish(scene, layer, lite, cache) {
  const pickups = [];
  for (const p of placements.filter((p) => p.layer === layer)) {
    if (!cache.has(p.model))
      cache.set(
        p.model,
        prop(p.model, lite, p.model === "telephone" ? "base" : "complete"),
      );
    const m = cache.get(p.model).clone();
    if (p.model === "case" && p.y > 0) {
      // Dyed travel leather, same geometry and collision bounds.
      m.material = m.material.clone();
      m.material.color.set(0x88b8b5);
    }
    m.name = p.id;
    m.position.set(p.x, p.y, p.z);
    m.rotation.y = p.yaw;
    m.scale.setScalar(p.scale);
    scene.add(m);
    if (p.model === "cell") pickups.push([p, m]);
  }
  return pickups;
}
