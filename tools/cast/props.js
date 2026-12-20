import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
// Group the small hardware by attachment and finish to keep draw calls low.
export function props(mesh, rig, role) {
  const groups = new Map(),
    v = (...xyz) => new T.Vector3(...xyz);
  const brass = 0xcb9c54,
    leather = 0x3a2119,
    steel = 0xa4a09a,
    black = 0x18171c,
    teal = 0x2d514b,
    ivory = 0xe5ded1;
  function add(bone, c, shape, x = 0, y = 0, z = 0) {
    const key = bone + "_" + c;
    if (!groups.has(key)) groups.set(key, { bone, c, all: [] });
    groups
      .get(key)
      .all.push(
        shape.index
          ? shape.toNonIndexed().translate(x, y, z)
          : shape.translate(x, y, z),
      );
  }
  function box(b, c, x, y, z, w, h, d, angle = 0) {
    add(
      b,
      c,
      new RoundedBoxGeometry(
        w,
        h,
        d,
        1,
        Math.min(0.009, w * 0.23, h * 0.23, d * 0.23),
      ).rotateZ(angle),
      x,
      y,
      z,
    );
  }
  function disk(b, c, x, y, z, r, d, side = false) {
    add(
      b,
      c,
      new T.CylinderGeometry(r, r, d, 20)
        .rotateX(Math.PI / 2)
        .rotateY(side ? Math.PI / 2 : 0),
      x,
      y,
      z,
    );
  }
  function link(b, c, ps, r) {
    const path = new T.CatmullRomCurve3(ps.map((a) => v(...a)));
    add(b, c, new T.TubeGeometry(path, ps.length * 3, r, 7));
  }
  function loop(b, c, x, y, z, r, t) {
    add(b, c, new T.TorusGeometry(r, t, 6, 22), x, y, z);
  }
  const chest = "Chest",
    mid = "Ribs",
    head = "Head",
    eye = rig.pivots.EyeR;
  if (role === 1) {
    for (const side of [-1, 1])
      add(
        "Shin" + (side === 1 ? "R" : "L"),
        black,
        new T.CylinderGeometry(0.047, 0.044, 0.144, 14),
        side * 0.102,
        0.156,
        0,
      );
  }
  if (role === 0) {
    for (const s of [-1, 1]) {
      add(
        "Eye" + (s > 0 ? "R" : "L"),
        0x100f10,
        new T.SphereGeometry(0.013, 14, 10),
        s * eye.x,
        eye.y,
        eye.z,
      );
      link(
        chest,
        brass,
        [
          [s * 0.133, 1.532, 0.099],
          [s * 0.097, 1.456, 0.135],
          [s * 0.045, 1.38, 0.164],
          [0, 1.327, 0.186],
        ],
        0.003,
      );
      for (let j = 0; j < 3; j++)
        disk(mid, brass, s * 0.046, 1.264 - j * 0.073, 0.185, 0.009, 0.008);
    }
    loop(mid, brass, 0, 1.326, 0.192, 0.021, 0.004);
    link(
      head,
      0x50473a,
      [
        [0.046, eye.y + 0.076, eye.z - 0.002],
        [0.041, eye.y + 0.052, eye.z + 0.014],
        [0.052, eye.y + 0.032, eye.z + 0.011],
        [0.045, eye.y + 0.018, eye.z + 0.011],
      ],
      0.0014,
    );
  } else if (role === 1) {
    // Cross-body investigator's case.
    link(
      chest,
      leather,
      [
        [-0.132, 1.494, -0.089],
        [-0.15, 1.506, 0.031],
        [-0.136, 1.46, 0.116],
        [-0.058, 1.347, 0.182],
        [0.015, 1.241, 0.204],
      ],
      0.016,
    );
    link(
      mid,
      leather,
      [
        [0.015, 1.241, 0.204],
        [0.102, 1.117, 0.173],
        [0.187, 0.971, 0.091],
      ],
      0.016,
    );
    box(mid, brass, 0.075, 1.162, 0.193, 0.042, 0.032, 0.009, -0.56);
    box("Hips", leather, 0.176, 0.874, 0.112, 0.137, 0.201, 0.099);
    box("Hips", 0x6c412b, 0.176, 0.93, 0.166, 0.141, 0.083, 0.015);
    box("Hips", brass, 0.176, 0.895, 0.178, 0.038, 0.033, 0.008);
    disk(chest, brass, 0.106, 1.373, 0.164, 0.021, 0.009);
    disk(chest, 0x524032, 0.106, 1.373, 0.17, 0.014, 0.009);
  } else if (role === 2) {
    for (const s of [-1, 1]) {
      link(
        chest,
        leather,
        [
          [s * 0.075, 1.505, 0.02],
          [s * 0.088, 1.42, 0.142],
          [s * 0.096, 1.323, 0.197],
          [s * 0.08, 1.207, 0.207],
        ],
        0.007,
      );
      disk(mid, steel, s * 0.059, 1.189, 0.201, 0.018, 0.02);
    }
    box(mid, black, 0, 1.14, 0.199, 0.19, 0.106, 0.065);
    box(mid, steel, 0, 1.184, 0.201, 0.194, 0.023, 0.068);
    box(mid, black, -0.034, 1.202, 0.195, 0.059, 0.022, 0.044);
    box(mid, 0x98afae, -0.035, 1.198, 0.221, 0.038, 0.015, 0.009);
    for (const [c, z, r, d] of [
      [steel, 0.213, 0.053, 0.019],
      [black, 0.238, 0.048, 0.048],
      [steel, 0.262, 0.043, 0.004],
      [black, 0.266, 0.04, 0.007],
      [0x1c3440, 0.27, 0.032, 0.005],
    ])
      disk(mid, c, 0.013, 1.134, z + 0.027, r, d);
  } else if (role === 3) {
    const y = eye.y - 0.018,
      z = eye.z - 0.098;
    link(
      head,
      black,
      [
        [-0.111, y, z],
        [-0.107, y + 0.112, z],
        [-0.072, y + 0.156, z],
        [0, y + 0.175, z],
        [0.072, y + 0.156, z],
        [0.107, y + 0.112, z],
        [0.111, y, z],
      ],
      0.014,
    );
    for (const s of [-1, 1]) {
      disk(head, black, s * 0.109, y, z, 0.054, 0.042, true);
      disk(head, teal, s * 0.135, y, z, 0.042, 0.013, true);
      disk(head, brass, s * 0.144, y, z, 0.018, 0.006, true);
    }
  } else if (role === 4) {
    // Body-mounted first aid bag. It follows the pelvis during a sprint.
    link(
      chest,
      teal,
      [
        [0.135, 1.456, -0.055],
        [0.119, 1.481, 0.058],
        [0.083, 1.382, 0.16],
        [-0.029, 1.218, 0.177],
      ],
      0.016,
    );
    link(
      mid,
      teal,
      [
        [-0.029, 1.218, 0.177],
        [-0.077, 1.088, 0.152],
        [-0.13, 0.975, 0.128],
      ],
      0.016,
    );
    box("Hips", teal, -0.132, 0.87, 0.124, 0.209, 0.163, 0.107);
    box("Hips", 0x41665a, -0.132, 0.909, 0.177, 0.21, 0.081, 0.019);
    for (const a of [0, Math.PI / 2])
      box("Hips", ivory, -0.132, 0.887, 0.19, 0.025, 0.092, 0.008, a);
    for (const a of [0, Math.PI / 2])
      box(chest, 0x366052, -0.071, 1.373, 0.158, 0.018, 0.065, 0.008, a);
  } else {
    box(chest, brass, 0.107, 1.369, 0.166, 0.082, 0.026, 0.008);
    box(chest, black, 0.107, 1.37, 0.171, 0.061, 0.006, 0.003);
    for (let j = 0; j < 4; j++)
      disk(mid, brass, 0, 1.244 - j * 0.058, 0.2, 0.008, 0.007);
    link(
      mid,
      brass,
      [
        [0, 1.127, 0.21],
        [0.056, 1.043, 0.204],
        [0.12, 1.028, 0.165],
        [0.163, 1.094, 0.112],
      ],
      0.0035,
    );
    loop("Hips", brass, 0.154, 0.959, 0.124, 0.032, 0.0045);
    for (let j = 0; j < 3; j++) {
      const x = 0.133 + 0.021 * j,
        y = 0.877 - 0.012 * (j % 2);
      loop("Hips", brass, x, 0.932, 0.133, 0.014, 0.003);
      box("Hips", brass, x, y, 0.135, 0.009, 0.092, 0.009);
      box("Hips", brass, x + 0.007, y - 0.039, 0.135, 0.021, 0.018, 0.009);
    }
  }
  for (const [key, { bone, c, all }] of groups) {
    const metal = [brass, steel].includes(c);
    mesh.rigid(key, mergeVertices(mergeGeometries(all)), bone, {
      tint: c,
      roughness: metal ? 0.32 : 0.59,
      metalness: metal ? 0.51 : 0.04,
    });
  }
}
