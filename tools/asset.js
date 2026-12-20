import fs from "node:fs";
export const roles = [
  "Detective",
  "Journalist",
  "Hacker",
  "Medic",
  "Insider",
  "Silencer",
];
export function asset(role) {
  const b = fs.readFileSync("public/models/" + role + ".glb"),
    len = b.readUInt32LE(12),
    doc = JSON.parse(b.subarray(20, 20 + len));
  let data = doc.bufferViews.map((v) =>
    b.subarray(28 + len + v.byteOffset, 28 + len + v.byteOffset + v.byteLength),
  );
  function array(id) {
    const a = doc.accessors[id],
      bytes = data[a.bufferView];
    const Type = {
      5126: Float32Array,
      5125: Uint32Array,
      5123: Uint16Array,
      5121: Uint8Array,
    }[a.componentType];
    if (
      a.byteOffset ||
      bytes.length !==
        a.count *
          { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type] *
          Type.BYTES_PER_ELEMENT
    )
      throw Error("unexpected packing");
    return new Type(
      bytes.buffer,
      bytes.byteOffset,
      bytes.length / Type.BYTES_PER_ELEMENT,
    );
  }
  function replace(id, values, size) {
    const a = doc.accessors[id];
    a.count = values.length / size;
    if (a.min || a.max) {
      a.min = Array(size).fill(Infinity);
      a.max = Array(size).fill(-Infinity);
      for (let i = 0; i < values.length; i++) {
        const k = i % size;
        a.min[k] = Math.min(a.min[k], values[i]);
        a.max[k] = Math.max(a.max[k], values[i]);
      }
    }
    data[a.bufferView] = Buffer.from(
      values.buffer,
      values.byteOffset,
      values.byteLength,
    );
  }
  function compact(prim, index) {
    const used = [...new Set(index)],
      map = new Map(used.map((old, i) => [old, i]));
    for (const id of Object.values(prim.attributes)) {
      const original = array(id),
        size = original.length / doc.accessors[id].count,
        subset = new original.constructor(used.length * size);
      used.forEach((old, i) =>
        subset.set(original.subarray(old * size, (old + 1) * size), i * size),
      );
      replace(id, subset, size);
    }
    const a = doc.accessors[prim.indices];
    a.componentType = 5123;
    if (used.length > 65534 || !used.length)
      throw Error("invalid vertex count");
    replace(
      prim.indices,
      Uint16Array.from(index, (i) => map.get(i)),
      1,
    );
  }
  function save(folder, keep, root = "public") {
    if (keep) {
      doc.accessors = keep.map((id) => doc.accessors[id]);
      const views = [...doc.accessors, ...(doc.images || [])];
      doc.bufferViews = views.map((a) => doc.bufferViews[a.bufferView]);
      data = views.map((a) => data[a.bufferView]);
      views.forEach((a, i) => (a.bufferView = i));
    }
    let cursor = 0;
    const chunks = [];
    data.forEach((bytes, i) => {
      const v = doc.bufferViews[i];
      v.byteOffset = cursor;
      v.byteLength = bytes.length;
      const pad = Buffer.alloc((4 - (bytes.length % 4)) % 4);
      chunks.push(bytes, pad);
      cursor += bytes.length + pad.length;
    });
    doc.buffers[0].byteLength = cursor;
    const json = Buffer.from(JSON.stringify(doc)),
      header = Buffer.alloc(20),
      bin = Buffer.alloc(8),
      pad = Buffer.alloc((4 - (json.length % 4)) % 4, 32);
    const size = json.length + pad.length;
    header.write("glTF");
    header.writeUInt32LE(2, 4);
    header.writeUInt32LE(28 + size + cursor, 8);
    header.writeUInt32LE(size, 12);
    header.write("JSON", 16);
    bin.writeUInt32LE(cursor);
    bin.write("BIN", 4);
    fs.mkdirSync(root + "/" + folder, { recursive: true });
    fs.writeFileSync(
      root + "/" + folder + "/" + role + ".glb",
      Buffer.concat([header, json, pad, bin, ...chunks]),
    );
  }
  return { doc, array, data, compact, replace, save };
}
