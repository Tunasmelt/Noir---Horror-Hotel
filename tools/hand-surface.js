// Subdivide in the bind pose. A shared midpoint per edge follows the two
// tangent planes. UV duplicates keep separate texture coordinates.
import * as T from "three";
export function refineHand(prim, array, replace) {
  const attr = prim.attributes;
  const src = Object.fromEntries(
    Object.entries(attr).map(([key, id]) => [key, array(id)]),
  );
  const count = src.POSITION.length / 3;
  const dst = Object.fromEntries(
    Object.entries(src).map(([key, arr]) => [key, Array.from(arr)]),
  );
  const source = array(prim.indices),
    indices = [],
    edges = new Map();
  const pos = (i) => new T.Vector3().fromArray(src.POSITION, 3 * i);
  const norm = (i) => new T.Vector3().fromArray(src.NORMAL, 3 * i);
  // Use one displacement normal at every shared seam to keep silhouettes closed.
  const jointNormals = new Map();
  const key = (i) => src.POSITION.subarray(3 * i, 3 * i + 3).join(",");
  for (let i = 0; i < count; i++) {
    const id = key(i);
    if (!jointNormals.has(id)) jointNormals.set(id, new T.Vector3());
    jointNormals.get(id).add(norm(i));
  }
  for (const n of jointNormals.values()) n.normalize();
  function split(a, b) {
    if (a > b) [a, b] = [b, a];
    const id = a * count + b;
    if (edges.has(id)) return edges.get(id);
    const index = dst.POSITION.length / 3;
    const x = pos(a),
      y = pos(b),
      delta = y.clone().sub(x);
    const na = jointNormals.get(key(a)),
      nb = jointNormals.get(key(b));
    const middle = x.clone().lerp(y, 0.5);
    const offset = nb
      .clone()
      .multiplyScalar(delta.dot(nb))
      .addScaledVector(na, -delta.dot(na))
      .multiplyScalar(0.102);
    middle.add(offset.clampLength(0, 0.0014));
    dst.POSITION.push(...middle.toArray());
    const n = norm(a).add(norm(b)).normalize();
    dst.NORMAL.push(...(n.lengthSq() ? n : norm(a)).toArray());
    if (src.TEXCOORD_0)
      for (let j = 0; j < 2; j++)
        dst.TEXCOORD_0.push(
          (src.TEXCOORD_0[a * 2 + j] + src.TEXCOORD_0[b * 2 + j]) * 0.5,
        );
    const weights = new Map();
    for (const i of [a, b])
      for (let j = i * 4; j < i * 4 + 4; j++) {
        const joint = src.JOINTS_0[j];
        weights.set(joint, (weights.get(joint) || 0) + src.WEIGHTS_0[j]);
      }
    const list = Array.from(weights)
      .filter((x) => x[1] > 0)
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, 4);
    const total = list.reduce((v, item) => v + item[1], 0);
    for (let j = 0; j < 4; j++) {
      dst.JOINTS_0.push(list[j]?.[0] || 0);
      dst.WEIGHTS_0.push((list[j]?.[1] || 0) / total);
    }
    edges.set(id, index);
    return index;
  }
  for (let j = 0; j < source.length; j += 3) {
    const a = source[j],
      b = source[j + 1],
      c = source[j + 2],
      d = split(a, b),
      e = split(b, c),
      f = split(c, a);
    indices.push(a, d, f, d, b, e, f, e, c, d, e, f);
  }
  if (dst.POSITION.length / 3 > 65535)
    throw Error("Hand exceeds unsigned short index range");
  for (const [key, id] of Object.entries(attr))
    replace(id, new src[key].constructor(dst[key]), src[key].length / count);
  replace(prim.indices, Uint16Array.from(indices), 1);
}
