import { Vector3 } from "three";
// Work in the exported bind pose. Distance fields keep duplicate UV seams together.
export function sculptPads(vertices, normals, joints) {
  const shapes = [],
    changed = new Set();
  for (const [name, m] of joints) {
    const match = /^(Index|Middle|Ring|Little|Thumb)([123])([RL])$/.exec(name);
    if (!match) continue;
    const [_, digit, n, side] = match,
      s = side === "R" ? 1 : -1;
    const pose = m.clone().invert(),
      thumb = digit === "Thumb";
    const at = (x, y, z) => new Vector3(s * x, y, z).applyMatrix4(pose);
    if (n === "3")
      shapes.push({
        center: at(thumb ? -0.015 : -0.009, -0.012, -0.002),
        width: thumb ? 0.016 : 0.012,
        amount: digit === "Little" ? 0.00081 : 0.00114,
        name,
      });
    else {
      shapes.push({
        center: at(0.008, 0, 0),
        width: n === "1" ? 0.013 : 0.008,
        amount: n === "1" ? 0.00142 : 0.00094,
      });
      shapes.push({
        center: at(-0.009, -0.001, 0),
        width: 0.0055,
        amount: -0.00057,
      });
    }
  }
  const v = new Vector3(),
    field = new Map();
  for (let i = 0; i < vertices.length; i += 3) {
    v.fromArray(vertices, i);
    const key = v.toArray().join(",");
    let entry = field.get(key);
    if (!entry) {
      let elevation = 0;
      for (const a of shapes) {
        const d = v.distanceToSquared(a.center) / a.width ** 2;
        if (d > 6) continue;
        if (d < 2 && a.name) changed.add(a.name);
        elevation += a.amount * Math.exp(-d);
      }
      entry = {
        shift: Math.min(0.0016, elevation),
        normal: new Vector3(),
        ids: [],
      };
      field.set(key, entry);
    }
    entry.normal.add(v.fromArray(normals, i));
    entry.ids.push(i);
  }
  for (const { shift, normal, ids } of field.values()) {
    normal.normalize().multiplyScalar(shift);
    for (const i of ids)
      v.fromArray(vertices, i).add(normal).toArray(vertices, i);
  }
  return changed;
}
