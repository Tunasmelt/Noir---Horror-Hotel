import { turnClip } from "../src/engine/steering.js";
export function exportTurns(doc, data, animations) {
  const source = animations.find((c) => c.name === "Walk");
  function store(a, type, width, bounds = false) {
    const bufferView = data.length;
    data.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
    doc.bufferViews.push({ buffer: 0 });
    const acc = {
      bufferView,
      type,
      componentType: 5126,
      count: a.length / width,
    };
    if (bounds) {
      acc.min = Array.from({ length: width }, (_, i) =>
        Math.min(...a.filter((_, k) => k % width === i)),
      );
      acc.max = Array.from({ length: width }, (_, i) =>
        Math.max(...a.filter((_, k) => k % width === i)),
      );
    }
    return doc.accessors.push(acc) - 1;
  }
  for (const sign of [-1, 1]) {
    const clip = turnClip(source, sign),
      channels = [],
      samplers = [];
    for (const track of clip.tracks) {
      const [bone, key] = track.name.split("."),
        node = doc.nodes.findIndex((n) => n.name === bone);
      if (node < 0) throw new Error("Unknown turn joint " + bone);
      const rotation = key === "quaternion";
      const input = store(track.times, "SCALAR", 1, true),
        output = store(
          track.values,
          rotation ? "VEC4" : "VEC3",
          rotation ? 4 : 3,
        );
      channels.push({
        sampler: samplers.length,
        target: { node, path: rotation ? "rotation" : "translation" },
      });
      samplers.push({ input, output, interpolation: "LINEAR" });
    }
    doc.animations.push({ name: clip.name, channels, samplers });
  }
}
