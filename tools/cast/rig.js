import * as T from "three";
import { base } from "./source.js";
const V = (...p) => new T.Vector3(...p);
const fingers = ["Thumb", "Index", "Middle", "Ring", "Little"];
function label(key) {
  const n = key.split("_")[0],
    s = n.endsWith(".L") ? "R" : "L";
  if (n.startsWith("pelvis") || n === "root" || n === "spine05") return "Hips";
  if (n === "spine04" || n === "spine03") return "Spine";
  if (n === "spine02") return "Ribs";
  if (n === "spine01" || n.startsWith("breast")) return "Chest";
  if (n.startsWith("neck")) return "Neck";
  if (/^upperleg/.test(n)) return "Thigh" + s;
  if (/^lowerleg/.test(n)) return "Shin" + s;
  if (/^toe/.test(n)) return "Toe" + s;
  if (/^foot/.test(n)) return "Foot" + s;
  if (/^upperarm/.test(n)) return "Arm" + s;
  if (/^lowerarm/.test(n)) return "Forearm" + s;
  if (/^shoulder|clavicle/.test(n)) return "Clavicle" + s;
  if (/^wrist|metacarpal/.test(n)) return "Hand" + s;
  if (/^finger/.test(n)) return fingers[+n[6] - 1] + n[8] + s;
  if (/^jaw|oris01|oris07|tongue/.test(n)) return "Jaw";
  return "Head";
}
export function rig(body, role) {
  const joints = base.metadata.joint_pos_idxs;
  const src = (k) => {
    const ids = joints[k + "____head"];
    return ids
      .reduce((v, i) => v.add(body[i]), V())
      .multiplyScalar(1 / ids.length);
  };
  const hips = src("upperleg01.L");
  hips.x = 0;
  const height = src("upperarm01.L").y - hips.y;
  const scale = 0.524 / height;
  const width = [1.08, 1.02, 0.96, 0.95, 1, 1.04][role];
  const origin = V(0, 0.91, 0);
  const torso = (p) =>
    p
      .clone()
      .sub(hips)
      .multiply(V(scale * width, scale, scale))
      .add(origin);
  const bones = [],
    bind = {},
    pivots = {},
    indices = {};
  function joint(name, parent, pos, fn = torso) {
    const b = new T.Bone();
    b.name = name;
    bind[name] = fn;
    pivots[name] = pos;
    indices[name] = bones.length;
    b.position.copy(pos);
    if (parent) {
      parent.add(b);
      b.position.sub(pivots[parent.name]);
    }
    bones.push(b);
    return b;
  }
  function segment(from, to, start, end) {
    const axis = to.clone().sub(from),
      out = end.clone().sub(start);
    const ratio = out.length() / axis.length();
    axis.normalize();
    out.normalize();
    const q = new T.Quaternion().setFromUnitVectors(axis, out);
    return (p) => {
      const u = p.clone().sub(from);
      return u
        .multiplyScalar(scale)
        .addScaledVector(axis, (ratio - scale) * p.clone().sub(from).dot(axis))
        .applyQuaternion(q)
        .add(start);
    };
  }
  const root = joint("Hips", null, origin),
    spine = joint("Spine", root, V(0, 1, 0)),
    ribs = joint("Ribs", spine, torso(src("spine02"))),
    chest = joint("Chest", ribs, torso(src("spine01"))),
    neck = joint("Neck", chest, torso(src("neck01"))),
    head = joint("Head", neck, torso(src("head")));
  joint("Jaw", head, torso(src("jaw")));
  for (const s of [-1, 1]) {
    const k = s > 0 ? "R" : "L",
      side = s > 0 ? ".L" : ".R";
    joint("Eye" + k, head, torso(src("eye" + side)));
    const thigh = src("upperleg01" + side),
      knee = src("lowerleg01" + side),
      heel = src("foot" + side);
    const tx = (role === 2 || role === 4 ? 0.093 : 0.102) * s;
    const h = V(tx, 0.91, 0),
      n = V(tx, 0.501, 0),
      a = V(tx, 0.111, 0);
    const upper = joint("Thigh" + k, root, h, segment(thigh, knee, h, n));
    const lower = joint("Shin" + k, upper, n, segment(knee, heel, n, a));
    const shoe = (p) =>
      p
        .clone()
        .sub(heel)
        .multiply(V(0.105, 0.099, 0.105))
        .add(a);
    const foot = joint("Foot" + k, lower, a, shoe);
    joint("Toe" + k, foot, V(tx, 0.046, 0.114), shoe);
    const clav = joint("Clavicle" + k, chest, torso(src("clavicle" + side)));
    const shoulder = src("upperarm01" + side),
      elbow = src("lowerarm01" + side),
      wrist = src("wrist" + side);
    const top = torso(shoulder);
    top.x += 0.012 * s;
    const mid = V(top.x + 0.066 * s, 1.135, -0.006),
      end = V(top.x + 0.089 * s, 0.876, 0.006);
    const arm = joint("Arm" + k, clav, top, segment(shoulder, elbow, top, mid));
    const fore = joint(
      "Forearm" + k,
      arm,
      mid,
      segment(elbow, wrist, mid, end),
    );
    const palm = src("finger3-1" + side);
    const handFit = segment(
      wrist,
      palm,
      end,
      end.clone().add(V(0.004 * s, -0.093, 0.012)),
    );
    const hand = joint("Hand" + k, fore, end, handFit);
    for (let digit = 0; digit < 5; digit++) {
      let last = hand;
      for (let j = 1; j <= 3; j++) {
        const point = src("finger" + (digit + 1) + "-" + j + side);
        last = joint(fingers[digit] + j + k, last, handFit(point), handFit);
      }
    }
  }
  root.updateMatrixWorld(true);
  const labels = base.bones.map((b) => label(b.name));
  function skin(d, j, v, fixed) {
    const influences = new Map();
    if (fixed) influences.set(fixed, 1);
    else
      for (let a = 0; a < d.influencesPerVertex; a++) {
        const b = j * d.influencesPerVertex + a,
          w = d.skinWeights[b],
          name = labels[d.skinIndices[b]];
        if (w > 0) influences.set(name, (influences.get(name) || 0) + w);
      }
    const ids = [0, 0, 0, 0],
      weights = [0, 0, 0, 0],
      point = V();
    let total = 0,
      i = 0;
    for (const [name, w] of influences) {
      point.addScaledVector(bind[name](v), w);
      ids[i] = indices[name];
      weights[i++] = w;
      total += w;
    }
    if (!total) throw Error("Unbound vertex " + j);
    return {
      ids,
      weights: weights.map((w) => w / total),
      point: point.divideScalar(total),
    };
  }
  return { bones, skin, indices, pivots, torso };
}
