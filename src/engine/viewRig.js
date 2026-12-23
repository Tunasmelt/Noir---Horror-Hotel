import { supportHand } from "./contact.js";
import { fingerContact } from "./contact.js";
import { complexion } from "./skin.js";
import * as T from "three";
import { grain } from "./surfaces.js";
export const wardrobe = {
  Detective: [0x403539, 0x734638, 0xb88749],
  Journalist: [0x763942, 0x3c2722, 0xd1ac87],
  Hacker: [0x243445, 0x25262e, 0x60989f],
  Medic: [0x536e64, 0xc9d0bd, 0x934136],
  Insider: [0x52382c, 0x3d201f, 0xe6b259],
  Silencer: [0x242330, 0x120f18, 0xa18b61],
};
// Local knuckle XYZ and two flexion angles, fitted to the four pad centres
// along the torch axis in the order index, middle, ring, little.
const wrap = {
  Detective: [
    [0.483, 0.292, 0.369, 0.533, 0.519],
    [0.045, 0.025, 0.916, 0.418, 0.408],
    [-0.141, -0.163, 1.037, 0.321, 0.283],
    [-0.444, -0.32, 0.818, 0.277, 0.24],
  ],
  Journalist: [
    [0.42, 0.246, 0.514, 0.464, 0.441],
    [0.06, 0.061, 0.973, 0.388, 0.361],
    [-0.037, -0.062, 1.088, 0.267, 0.223],
    [-0.271, -0.168, 0.887, 0.231, 0.18],
  ],
  Medic: [
    [0.423, 0.246, 0.523, 0.457, 0.436],
    [0.071, 0.062, 0.972, 0.392, 0.359],
    [-0.035, -0.068, 1.088, 0.27, 0.225],
    [-0.28, -0.17, 0.878, 0.231, 0.174],
  ],
  Hacker: [
    [0.534, 0.311, 0.339, 0.527, 0.517],
    [0.044, 0.026, 0.934, 0.404, 0.413],
    [-0.162, -0.187, 1.083, 0.27, 0.272],
    [-0.504, -0.371, 0.825, 0.234, 0.248],
  ],
  Insider: [
    [0.496, 0.297, 0.36, 0.532, 0.508],
    [0.041, 0.03, 0.925, 0.413, 0.396],
    [-0.147, -0.164, 1.056, 0.294, 0.262],
    [-0.458, -0.325, 0.83, 0.259, 0.229],
  ],
  Silencer: [
    [0.504, 0.305, 0.316, 0.566, 0.534],
    [0.038, 0.018, 0.905, 0.432, 0.418],
    [-0.17, -0.19, 1.03, 0.326, 0.284],
    [-0.495, -0.361, 0.805, 0.282, 0.242],
  ],
};
// Thumb opposition puts the other four pads behind each object's local face.
const support = {
  record: [
    [-0.081, 0.111, -0.229, -0.536, -0.271],
    [-0.113, 0.29, -0.429, -0.53, -0.22],
    [-0.14, 0.423, -0.445, -0.528, -0.216],
    [-0.25, 0.515, -0.219, -0.439, -0.224],
  ],
  cell: [
    [0.111, 0.012, 0.257, -0.417, -0.423],
    [-0.178, 0.215, -0.185, -0.641, -0.405],
    [-0.227, 0.463, -0.39, -0.706, -0.41],
    [-0.154, 0.705, -0.46, -0.731, -0.394],
  ],
};
export function barrelMount() {
  return new T.Matrix4()
    .makeRotationFromEuler(new T.Euler(-0.215, -0.254, 0.243))
    .setPosition(0.0021, 0.01711, 0);
}
export function bindHands(scene, arms, role, lite = false) {
  scene.updateMatrixWorld(true);
  const mesh = scene.getObjectByProperty("isSkinnedMesh", true);
  mesh.frustumCulled = false;
  if (role !== "Silencer") complexion(mesh, lite);
  else if (!lite && mesh.geometry.attributes.uv) {
    mesh.material.bumpMap = grain();
    mesh.material.bumpScale = 0.00009;
  }
  const bone = (k) => scene.getObjectByName(k);
  // The cast is named in front view. R is the avatar's anatomical left.
  const solve = fingerContact();
  const branches = ["R", "L"].map((side, i) => {
    const wrist = bone("Hand" + side),
      forearm = bone("Forearm" + side);
    const inverse = forearm.parent.matrixWorld.clone().invert();
    const offset = wrist.matrixWorld
      .clone()
      .invert()
      .multiply(forearm.matrixWorld);
    const mount = i
      ? lampWrist()
      : new T.Matrix4()
          .makeBasis(
            new T.Vector3(0, 1, 0),
            new T.Vector3(0, 0, 1),
            new T.Vector3(1, 0, 0),
          )
          .setPosition(0, 0.014, 0.025);

    const thumb = [1, 2, 3].map((j) => bone("Thumb" + j + side));
    const local = new T.Matrix4();
    const digits = ["Index", "Middle", "Ring", "Little"].map((name) =>
      [1, 2, 3].map((j) => bone(name + j + side)),
    );
    return (reach, grip, click, point = 0, item, frame) => {
      const g = arms[i].g;
      g.updateWorldMatrix(true, false);
      local
        .copy(inverse)
        .multiply(g.matrixWorld)
        .multiply(mount)
        .multiply(offset);
      local.decompose(forearm.position, forearm.quaternion, forearm.scale);
      const hook = frame?.horizontal ? grip : 0;
      digits.forEach(([base, mid, tip], j) => {
        if (i) {
          fitDigit([base, mid, tip], j, role);
          return;
        }
        // Stagger the smaller digits while preserving the calibrated end poses.
        const open = 4 * reach * (1 - reach);
        const closing = T.MathUtils.clamp(
          grip + (j - 1.5) * 0.087 * 4 * grip * (1 - grip),
          0,
          1,
        );
        const curl =
          (0.39 + 0.095 * j) * (1 - reach) +
          0.06 * reach +
          closing * (0.73 + 0.085 * j) +
          0.049 * j * open +
          point * (j === 0 ? -0.04 : 0.76);
        const fold = item
          ? Math.min(1, grip / (item === "record" ? 0.48 : 0.93))
          : 0;
        const [splay, roll, flex, pip, dip] = support[item || "record"][j];
        base.rotation.set(
          splay * fold + (j - 1.27) * 0.072 * open * (1 - fold),
          roll * fold,
          T.MathUtils.lerp(-0.32 * curl, flex, fold),
        );
        mid.rotation.z = T.MathUtils.lerp(-curl, pip, fold);
        tip.rotation.z = T.MathUtils.lerp(-0.65 * curl, dip, fold);
        if (frame?.plant) {
          // Spread the finger pads across the surface.
          base.rotation.x += (j - 1.45) * 0.11 * frame.plant;
          mid.rotation.z += 0.047 * frame.plant;
          tip.rotation.z += 0.028 * frame.plant;
        }
        if (hook) {
          base.rotation.x += [0.381, -0.151, -0.47, -0.5][j] * hook;
          base.rotation.z += [0.31, 0.025, -0.115, 0.117][j] * hook;
          mid.rotation.z += 0.26 * hook;
        }
      });
      if (i) {
        fitThumb(thumb, role, click);
      } else {
        thumb[0].rotation.set(
          0.88 * hook,
          0.28 * reach + 0.31 * grip + 0.67 * point - 0.551 * hook,
          1.1 * hook,
        );
        thumb[1].rotation.z = -0.28 * reach - 0.23 * grip - 0.579 * hook;
        thumb[2].rotation.z = -0.32 * grip - 0.64 * hook;
        if (frame?.collect && grip > 0) {
          const fold = Math.min(1, grip / (item === "record" ? 0.48 : 0.93));
          solve(digits, frame, fold * fold * frame.contact);
        }
      }
    };
  });
  const supportRight = supportHand(bone);
  const update = (reach, grip, press, point = 0, item, frame) => {
    branches.forEach((apply) => apply(reach, grip, press, point, item, frame));
    supportRight(frame);
  };
  update(0,0,0);
  supportRight.captureRest();
  // Measure each skeleton once in cuff space. Interpolate during finger closure.
  const samples = [0, 0.48, 0.93].map((curl) => {
    update(1, curl, 0);
    const tip = bone("Thumb3R");
    tip.updateWorldMatrix(true, false);
    const p = new T.Vector3(-0.015, -0.013, 0.002).applyMatrix4(
      tip.matrixWorld,
    );
    return arms[0].g.worldToLocal(p);
  });
  update.pad = (curl) =>
    curl <= 0.48
      ? samples[0].clone().lerp(samples[1], curl / 0.48)
      : samples[1].clone().lerp(samples[2], (curl - 0.48) / 0.45);
  update(1, 0, 0, 1);
  const index = bone("Index3R");
  index.updateWorldMatrix(true, false);
  update.index = arms[0].g.worldToLocal(
    new T.Vector3(-0.009, -0.011, -0.002).applyMatrix4(index.matrixWorld),
  );
  // Midpoint between the opposing thumb and middle pad on a closed fist.
  update(1, 1, 0);
  const middle = bone("Middle3R");
  middle.updateWorldMatrix(true, false);
  update.wrap = arms[0].g
    .worldToLocal(
      new T.Vector3(-0.009, -0.011, -0.002).applyMatrix4(middle.matrixWorld),
    )
    .lerp(samples[2], 0.5);
  // Horizontal hardware puts the thumb on the near face of the pull.
  update(1, 1, 0, 0, undefined, { horizontal: true });
  middle.updateWorldMatrix(true, false);
  const other = bone("Thumb3R");
  other.updateWorldMatrix(true, false);
  update.wrap.horizontal = arms[0].g.worldToLocal(
    new T.Vector3(-0.009, -0.011, -0.002)
      .applyMatrix4(middle.matrixWorld)
      .lerp(
        new T.Vector3(-0.015, -0.013, 0.002).applyMatrix4(other.matrixWorld),
        0.5,
      ),
  );
  update.assist = [0.4, 0.8].map((curl) => {
    update(1, curl, 0);
    return arms[0].g.worldToLocal(
      bone("Middle2R").getWorldPosition(new T.Vector3()),
    );
  });
  update(1, 0, 0, 0, undefined, { plant: 1 });
  update.plant = arms[0].g.worldToLocal(
    bone("Middle2R").getWorldPosition(new T.Vector3()),
  );
  return update;
}

export function lampWrist() {
  return new T.Matrix4()
    .makeBasis(
      new T.Vector3(0, 1, 0),
      new T.Vector3(1, 0, 0),
      new T.Vector3(0, 0, -1),
    )
    .setPosition(0.056, -0.008, 0.016)
    .premultiply(barrelMount());
}
export function fitDigit([base, mid, tip], j, role) {
  const [splay, roll, flex, pip, dip] = (wrap[role] || wrap.Detective)[j];
  base.rotation.set(splay, roll, flex + (j === 3 ? 0.103 : 0));
  mid.rotation.z = pip;
  tip.rotation.z = dip;
}
export function fitThumb(thumb, role, click = 0) {
  const longer = role === "Medic" || role === "Journalist";
  thumb[0].rotation.set(0.283, 0.771, 0.649);
  thumb[1].rotation.set(
    0,
    0.087,
    -0.451 + (longer ? 0.165 : 0) - 0.071 * click,
  );
  thumb[2].rotation.z = -0.839 + (longer ? 0.13 : 0) - 0.095 * click;
}
