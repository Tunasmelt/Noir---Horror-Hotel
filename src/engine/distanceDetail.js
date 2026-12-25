import { BufferAttribute } from "three";

// Reuse the original rig, weights, morphs and materials. Upload both index ranges
// once so crossing the distance threshold never allocates a new GPU buffer.
export function distanceDetail(root, simplifier, full = false) {
  const ranges = [];
  let adaptive = false;
  root.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    const g = mesh.geometry, src = g.index?.array, pos = g.attributes.position;
    if (!src || src.length < 1800 || g.groups.length || pos.isInterleavedBufferAttribute ||
        g.drawRange.start || g.drawRange.count < src.length) return;
    const [far] = simplifier.simplify(src, pos.array, 3, 3 * Math.floor(src.length * (full ? .42 : .32) / 3), full ? .009 : .018, []);
    if (!far.length || far.length >= src.length * .9) return;
    const both = new src.constructor(src.length + far.length);
    both.set(src);
    both.set(far, src.length);
    g.setIndex(new BufferAttribute(both, 1));
    g.setDrawRange(0, src.length);
    // The depth pass can use the lower-detail silhouette without changing
    // visible geometry. Restore before the next camera or light pass.
    if (mesh.onBeforeShadow === Object.getPrototypeOf(mesh).onBeforeShadow &&
        mesh.onAfterShadow === Object.getPrototypeOf(mesh).onAfterShadow) {
      let start, count;
      mesh.onBeforeShadow = () => {
        start = g.drawRange.start;
        count = g.drawRange.count;
        if (adaptive) g.setDrawRange(src.length, far.length);
      };
      mesh.onAfterShadow = () => g.setDrawRange(start, count);
    }
    ranges.push({g, near:src.length, far:far.length});
  });
  let reduced = false;
  return (distanceSquared, enabled, scale = 1) => {
    adaptive = enabled;
    // When the buffer shrinks, an actor at the same distance occupies
    // fewer pixels. Keep close-ups detailed and a separate return radius.
    const threshold = ((full ? 5 : 4) - Number(reduced)) * Math.max(.6, scale);
    const next = enabled && distanceSquared > threshold * threshold;
    if (next === reduced) return;
    reduced = next;
    for (const {g,near,far} of ranges)
      g.setDrawRange(reduced ? near : 0, reduced ? far : near);
  };
}
