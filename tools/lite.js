import { MeshoptSimplifier } from "three/addons/libs/meshopt_simplifier.module.js";
import { PNG } from "pngjs";
import { roles, asset } from "./asset.js";
await MeshoptSimplifier.ready;
for (const name of roles) {
  const { doc, array, compact, save, data } = asset(name);
  let before = 0,
    after = 0;
  for (const mesh of doc.meshes) {
    const prim = mesh.primitives[0],
      mat = doc.materials[prim.material].name;
    const index = array(prim.indices),
      position = array(prim.attributes.POSITION);
    before += index.length;
    let next = index;
    if (index.length > 1200 && !["Lashes", "Brow", "Iris"].includes(mat)) {
      const ratio =
        mat === "Skin"
          ? 0.64
          : mat === "Hair"
            ? 0.6
            : mat === "Porcelain"
              ? 0.66
              : 0.36;
      const [simplified] = MeshoptSimplifier.simplify(
        new Uint32Array(index),
        position,
        3,
        3 * Math.floor((index.length * ratio) / 3),
        0.012,
        [],
      );
      if (simplified.length) {
        compact(prim, simplified);
        next = simplified;
      }
    }
    after += next.length;
  }
  for (const { bufferView: id } of doc.images) {
    const src = PNG.sync.read(data[id]),
      w = src.width / 2,
      h = src.height / 2,
      dst = new PNG({ width: w, height: h });
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const start = 8 * (y * src.width + x),
          row = 4 * src.width;
        for (let c = 0; c < 4; c++) {
          const i = start + c,
            j = i + row;
          dst.data[(y * w + x) * 4 + c] = Math.round(
            (src.data[i] + src.data[i + 4] + src.data[j] + src.data[j + 4]) *
              0.25,
          );
        }
      }
    data[id] = PNG.sync.write(dst);
  }
  save("lite");
  console.log(name, before / 3, after / 3);
}
