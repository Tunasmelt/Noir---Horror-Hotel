import * as T from "three";
import { base, fit, data, json } from "./source.js";
import { readFileSync } from "node:fs";
export function meshes(body, rig) {
  const list = [],
    textures = new Map(),
    hidden = new Set();
  function include(name, geometry, settings = {}) {
    const {
      map,
      normal,
      roughness = 0.77,
      alpha = 0,
      metalness = 0,
      tint = 0xffffff,
    } = settings;
    const mat = new T.MeshStandardMaterial({
      roughness,
      metalness,
      alphaTest: alpha,
      vertexColors: !!geometry.attributes.color,
      color: tint,
      side: T.DoubleSide,
    });
    if (normal) {
      geometry.computeTangents();
      const t = geometry.attributes.tangent,
        n = geometry.attributes.normal;
      for (let j = 0; j < t.count; j++) {
        const u = new T.Vector3().fromBufferAttribute(t, j);
        if (u.lengthSq() < 1e-9) {
          const axis = new T.Vector3().fromBufferAttribute(n, j);
          u.crossVectors(
            axis,
            Math.abs(axis.x) < 0.8
              ? new T.Vector3(1, 0, 0)
              : new T.Vector3(0, 1, 0),
          ).normalize();
          t.setXYZW(j, u.x, u.y, u.z, 1);
        }
      }
    }
    mat.name = name;
    textures.set(name, { map, normal });
    const m = new T.SkinnedMesh(geometry, mat);
    m.name = name;
    list.push(m);
  }
  function part(name, path, opts = {}) {
    const folder = "proxies/" + path + "/",
      id = path.split("/").at(-1);
    const d = path ? json(folder + id + ".json") : base;
    const mat = d.materials[0];
    if (opts.cover)
      d.metadata.deleteVerts.forEach((remove, j) => {
        if (remove) hidden.add(j);
      });
    const coords = fit(d, body);
    const points = coords.map((v, j) => {
      const fixed = typeof opts.bone === "function" ? opts.bone(v) : opts.bone;
      const info = rig.skin(d, j, v, fixed);
      if (opts.alter) opts.alter(info.point, v, j);
      return info;
    });
    const verts = [],
      uv = [],
      idx = [],
      w = [],
      f = [],
      keys = new Map(),
      orig = [],
      norms = new Map(),
      colors = [];
    const src = d.faces;
    for (let i = 0; i < src.length;) {
      const fmt = src[i++],
        n = fmt & 1 ? 4 : 3;
      if (fmt !== 11 && fmt !== 10) throw Error(name + " face " + fmt);
      const ids = src.slice(i, i + n);
      i += n;
      const material = src[i++],
        maps = src.slice(i, i + n);
      i += n;
      if (!path && (material !== 0 || ids.every((j) => hidden.has(j))))
        continue;
      if (opts.accept && !opts.accept(ids.map((j) => points[j].point)))
        continue;
      const indices = ids.map((j, k) => {
        const t = maps[k],
          key = j + ":" + t;
        if (keys.has(key)) return keys.get(key);
        const { point, ids, weights } = points[j];
        const index = verts.length / 3;
        keys.set(key, index);
        orig.push(j);
        if (!norms.has(j)) norms.set(j, new T.Vector3());
        verts.push(...point.toArray());
        idx.push(...ids);
        w.push(...weights);
        uv.push(d.uvs[0][2 * t], 1 - d.uvs[0][2 * t + 1]);
        if (opts.color)
          colors.push(
            ...new T.Color(opts.color(point, coords[j], j)).toArray(),
          );
        return index;
      });
      f.push(indices[0], indices[1], indices[2]);
      if (n === 4) f.push(indices[0], indices[2], indices[3]);
    }
    const g = new T.BufferGeometry();
    g.setIndex(f);
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(idx, 4));
    g.setAttribute("skinWeight", new T.Float32BufferAttribute(w, 4));
    if (colors.length)
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    // Weld normals across UV islands but keep independent texture coordinates.
    const normal = g.attributes.normal;
    orig.forEach((j, i) =>
      norms.get(j).add(new T.Vector3().fromBufferAttribute(normal, i)),
    );
    orig.forEach((j, i) =>
      normal.setXYZ(i, ...norms.get(j).normalize().toArray()),
    );
    include(name, g, {
      ...opts,
      map: opts.map ?? (mat.mapDiffuse ? folder + mat.mapDiffuse : null),
      normal: mat.mapNormal ? folder + mat.mapNormal : null,
    });
  }
  function rigid(name, g, bone, settings) {
    const j = rig.indices[bone],
      n = g.attributes.position.count;
    const ids = new Uint16Array(n * 4),
      weights = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      ids[i * 4] = j;
      weights[i * 4] = 1;
    }
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
    g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
    include(name, g, settings);
  }
  return { list, textures, include, part, rigid };
}
function pad(b, byte = 0) {
  return Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, byte)]);
}
const word = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
// GLB uses sRGB for color maps and linear data for normal maps. Drop
// ancillary PNG metadata while preserving the original compressed pixels.
function packedPNG(b) {
  const parts = [b.subarray(0, 8)];
  for (let i = 8; i < b.length;) {
    const end = i + 12 + b.readUInt32BE(i);
    if (
      ["IHDR", "PLTE", "tRNS", "IDAT", "IEND"].includes(
        b.toString("ascii", i + 4, i + 8),
      )
    )
      parts.push(b.subarray(i, end));
    i = end;
  }
  return Buffer.concat(parts);
}
export function embed(buffer, maps) {
  const b = Buffer.from(buffer),
    end = 20 + b.readUInt32LE(12);
  const doc = JSON.parse(b.subarray(20, end)),
    chunks = [b.subarray(end + 8)];
  let size = chunks[0].length;
  // All garments were bound to the same skeleton in the same rest pose.
  for (const node of doc.nodes) if (node.skin != null) node.skin = 0;
  doc.skins = doc.skins.slice(0, 1);
  doc.textures = [];
  doc.images = [];
  const done = new Map();
  function texture(key) {
    if (done.has(key)) return done.get(key);
    const file = packedPNG(readFileSync(data + "/" + key)),
      image = pad(file);
    const index = doc.textures.length;
    doc.images.push({
      mimeType: "image/png",
      bufferView: doc.bufferViews.length,
    });
    doc.bufferViews.push({
      buffer: 0,
      byteOffset: size,
      byteLength: file.length,
    });
    doc.textures.push({ source: index });
    done.set(key, { index });
    size += image.length;
    chunks.push(image);
    return { index };
  }
  for (const m of doc.materials) {
    const { map, normal } = maps.get(m.name);
    if (map) m.pbrMetallicRoughness.baseColorTexture = texture(map);
    if (normal) m.normalTexture = { ...texture(normal), scale: 0.55 };
  }
  doc.buffers[0].byteLength = size;
  const header = pad(Buffer.from(JSON.stringify(doc)), 32);
  return Buffer.concat([
    b.subarray(0, 8),
    word(28 + header.length + size),
    word(header.length),
    Buffer.from("JSON"),
    header,
    word(size),
    Buffer.from("BIN\0"),
    ...chunks,
  ]);
}
