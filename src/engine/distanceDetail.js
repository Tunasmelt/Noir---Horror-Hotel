import { BufferAttribute } from "three";

// Reuse the Lite rig, weights, morphs and materials. Upload both index ranges
// once so crossing the distance threshold never allocates a new GPU buffer.
export function distanceDetail(root, simplifier) {
  const ranges = [];
  root.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    const g = mesh.geometry, src = g.index?.array, pos = g.attributes.position;
    if (!src || src.length < 1800 || g.groups.length || pos.isInterleavedBufferAttribute ||
        g.drawRange.start || g.drawRange.count < src.length) return;
    const [far] = simplifier.simplify(src, pos.array, 3, 3 * Math.floor(src.length * .32 / 3), .018, []);
    if (!far.length || far.length >= src.length * .9) return;
    const both = new src.constructor(src.length + far.length);
    both.set(src);
    both.set(far, src.length);
    g.setIndex(new BufferAttribute(both, 1));
    g.setDrawRange(0, src.length);
    ranges.push({g, near:src.length, far:far.length});
  });
  let reduced = false;
  return (distanceSquared, enabled) => {
    const next = enabled && distanceSquared > (reduced ? 3 * 3 : 4 * 4);
    if (next === reduced) return;
    reduced = next;
    for (const {g,near,far} of ranges)
      g.setDrawRange(reduced ? near : 0, reduced ? far : near);
  };
}
