import { exportTurns } from "./export-turns.js";
// Bake the runtime position deltas into named GLB shape keys for artists.
import { asset, roles } from "./asset.js";
import { loadCast } from "../tests/castFixture.js";
import { animateCast } from "../src/engine/actors.js";
for (const role of roles) {
  const { doc, data, save, replace } = asset(role);
  const cast = await loadCast(role);
  exportTurns(doc, data, cast.animations);
  const { scene } = animateCast(role, cast);
  let count = 0;
  // Bake the rest sculpt and the same head-parented strands into artist exports.
  const strands = scene.getObjectByName("Strands");
  if (strands) {
    const source = scene.getObjectByName("Skin").geometry.attributes;
    const attrs =
      doc.meshes[doc.nodes.find((n) => n.name === "Skin").mesh].primitives[0]
        .attributes;
    replace(attrs.POSITION, source.position.array, 3);
    replace(attrs.NORMAL, source.normal.array, 3);
    const g = strands.geometry;
    function store(a, index = false) {
      const bufferView = data.length;
      data.push(
        Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength),
      );
      doc.bufferViews.push({ buffer: 0, target: index ? 34963 : 34962 });
      const info = {
        bufferView,
        componentType: index ? 5123 : 5126,
        count: a.count,
        type: index ? "SCALAR" : "VEC3",
      };
      if (a === g.attributes.position) {
        g.computeBoundingBox();
        info.min = g.boundingBox.min.toArray();
        info.max = g.boundingBox.max.toArray();
      }
      return doc.accessors.push(info) - 1;
    }
    const material =
      doc.materials.push({
        name: "Hair fibres",
        doubleSided: true,
        pbrMetallicRoughness: { roughnessFactor: 0.52, metallicFactor: 0 },
      }) - 1;
    const primitive = {
      material,
      indices: store(g.index, true),
      attributes: {
        POSITION: store(g.attributes.position),
        NORMAL: store(g.attributes.normal),
        COLOR_0: store(g.attributes.color),
      },
    };
    const mesh =
      doc.meshes.push({ name: "Strands", primitives: [primitive] }) - 1;
    const node = doc.nodes.push({ name: "Strands", mesh }) - 1;
    const head = doc.nodes.find((n) => n.name === "Head");
    (head.children ??= []).push(node);
  }
  for (const node of doc.nodes) {
    if (node.mesh == null) continue;
    const obj = scene.getObjectByName(node.name);
    const morphs = obj.geometry.morphAttributes.position?.filter((m) =>
      m.array.some((v) => v !== 0),
    );
    if (!morphs?.length) continue;
    const mesh = doc.meshes[node.mesh],
      prim = mesh.primitives[0];
    mesh.weights = morphs.map(() => 0);
    mesh.extras = { ...mesh.extras, targetNames: morphs.map((m) => m.name) };
    prim.targets = morphs.map((m) => {
      const bufferView = doc.bufferViews.length;
      doc.bufferViews.push({ buffer: 0, target: 34962 });
      data.push(
        Buffer.from(m.array.buffer, m.array.byteOffset, m.array.byteLength),
      );
      const min = [Infinity, Infinity, Infinity],
        max = [-Infinity, -Infinity, -Infinity];
      m.array.forEach((v, i) => {
        min[i % 3] = Math.min(min[i % 3], v);
        max[i % 3] = Math.max(max[i % 3], v);
      });
      const id = doc.accessors.length;
      doc.accessors.push({
        bufferView,
        componentType: 5126,
        type: "VEC3",
        count: m.count,
        min,
        max,
      });
      count++;
      return { POSITION: id };
    });
  }
  save("editable", null, "exports");
  console.log(role, count, "shape keys");
}
