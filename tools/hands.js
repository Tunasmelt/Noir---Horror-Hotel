import { sculptPads } from "./pads.js";
import { Matrix4 } from "three";
import { refineHand } from "./hand-surface.js";
import { roles, asset } from "./asset.js";
for (const dense of [false, true])
  for (const role of roles) {
    const { doc, array, compact, replace, save } = asset(role);
    const node = doc.nodes.find((n) => ["Skin", "Gloves"].includes(n.name));
    const mesh = doc.meshes[node.mesh],
      prim = mesh.primitives[0],
      p = array(prim.attributes.POSITION),
      idx = array(prim.indices);
    const joints = array(prim.attributes.JOINTS_0),
      weights = array(prim.attributes.WEIGHTS_0);
    function hand(i) {
      if (p[3 * i + 1] > 0.966 || p[3 * i + 1] < 0.6) return false;
      for (let j = 4 * i; j < 4 * i + 4; j++) {
        const name = doc.nodes[doc.skins[0].joints[joints[j]]].name;
        if (
          weights[j] > 0.01 &&
          /^(Hand|Forearm|Thumb|Index|Middle|Ring|Little)/.test(name)
        )
          return true;
      }
      return false;
    }
    const subset = [];
    for (let i = 0; i < idx.length; i += 3)
      if (hand(idx[i]) && hand(idx[i + 1]) && hand(idx[i + 2]))
        subset.push(...idx.subarray(i, i + 3));
    compact(prim, subset);
    doc.nodes = doc.nodes.slice(0, 55).concat(node);
    doc.scenes[0].nodes = [0, 55];
    node.mesh = 0;
    doc.meshes = [mesh];
    doc.materials = [doc.materials[prim.material]];
    prim.material = 0;
    const ref = doc.materials[0].pbrMetallicRoughness.baseColorTexture;
    if (ref) {
      const texture = doc.textures[ref.index];
      doc.images = [doc.images[texture.source]];
      texture.source = ref.index = 0;
      doc.textures = [texture];
    } else {
      delete doc.images;
      delete doc.textures;
      delete prim.attributes.TEXCOORD_0;
    }
    delete doc.animations;
    if (dense) refineHand(prim, array, replace);
    const points = array(prim.attributes.POSITION),
      skin = doc.skins[0],
      inverse = array(skin.inverseBindMatrices);
    sculptPads(
      points,
      array(prim.attributes.NORMAL),
      skin.joints.map((id, i) => [
        doc.nodes[id].name,
        new Matrix4().fromArray(inverse, 16 * i),
      ]),
    );
    replace(prim.attributes.POSITION, points, 3);
    const keep = [];
    function refit(obj, k) {
      keep.push(obj[k]);
      obj[k] = keep.length - 1;
    }
    for (const key in prim.attributes) refit(prim.attributes, key);
    refit(prim, "indices");
    refit(doc.skins[0], "inverseBindMatrices");
    save(dense ? "hands" : "hands-lite", keep);
    console.log(
      role,
      dense ? "Full" : "Lite",
      (subset.length / 3) * (dense ? 4 : 1),
    );
  }
