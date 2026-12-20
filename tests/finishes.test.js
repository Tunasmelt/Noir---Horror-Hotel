import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { finishes } from "../src/engine/finishes.js";
import { bed } from "../src/engine/bed.js";
import * as T from "three";
test("each Full finish provides a local relief and colour pair", () => {
  for (const name in finishes)
    for (const suffix of ["", "-h"]) {
      const data = readFileSync("public/finishes/" + name + suffix + ".jpg");
      assert.equal(data.readUInt16BE(0), 0xffd8);
      assert.equal(data.readUInt16BE(data.length - 2), 0xffd9);
    }
});
test("both bed styles have lower cost Lite cloth and keep the under-bed opening", () => {
  for (const jade of [true, false]) {
    let high = Infinity;
    for (const lite of [false, true]) {
      const m = bed(jade, lite);
      const duvet = m.getObjectByName("Duvet");
      assert.ok(duvet.geometry.attributes.position.count < high);
      high = duvet.geometry.attributes.position.count;
      for (const child of m.children) {
        const b = new T.Box3().setFromObject(child);
        assert.ok(
          child.geometry.attributes.normal.array.every(Number.isFinite),
        );
        assert.ok(
          b.min.x >= -1.95 &&
            b.max.x <= 1.96 &&
            b.max.z < 1.5 &&
            b.min.z > -1.5,
        );
        if (["Duvet", "Mattress", "Frame"].includes(child.name))
          assert.ok(b.min.y > 0.24, child.name);
      }
    }
  }
});
test("the two portable furniture exports preserve valid cloth colour ranges", () => {
  for (const name of ["Lark", "Finch"]) {
    const file = readFileSync("assets/furniture/" + name + ".glb");
    assert.equal(file.readUInt32LE(8), file.length);
    const end = 20 + file.readUInt32LE(12);
    const gltf = JSON.parse(file.toString("utf8", 20, end));
    const prim =
      gltf.meshes[gltf.nodes.find((n) => n.name === "Duvet").mesh]
        .primitives[0];
    const acc = gltf.accessors[prim.attributes.COLOR_0];
    const view = gltf.bufferViews[acc.bufferView];
    assert.equal(acc.type, "VEC3");
    assert.equal(acc.componentType, 5126);
    const base = end + 8 + (view.byteOffset || 0) + (acc.byteOffset || 0);
    for (let j = 0; j < acc.count; j++)
      for (let c = 0; c < 3; c++) {
        const value = file.readFloatLE(
          base + j * (view.byteStride || 12) + 4 * c,
        );
        assert.ok(value >= 0 && value <= 1, name);
      }
  }
});
