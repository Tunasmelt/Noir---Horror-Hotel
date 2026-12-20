import { writeFile, mkdir } from "node:fs/promises";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { prop } from "../src/engine/props.js";
import { placements } from "../shared/placements.js";
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
await mkdir("assets/props", { recursive: true });
const models = [];
for (const name of new Set(placements.map((p) => p.model))) {
  const mesh = prop(name),
    low = prop(name, true);
  const file = "assets/props/" + name + ".glb";
  const data = await new GLTFExporter().parseAsync(mesh, { binary: true });
  await writeFile(file, new Uint8Array(data));
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox;
  models.push({
    name,
    file,
    triangles: mesh.geometry.attributes.position.count / 3,
    lite: low.geometry.attributes.position.count / 3,
    bounds: [min.toArray(), max.toArray()],
  });
}
await writeFile(
  "assets/catalogue.json",
  JSON.stringify({ units: "metres", models, placements }, null, 2) + "\n",
);
console.log(models.length, "models,", placements.length, "placements");
import { bed } from "../src/engine/bed.js";
await mkdir("assets/furniture", { recursive: true });
for (const jade of [false, true]) {
  const obj = bed(jade);
  // A lit fold can have a multiplier above one in the renderer. Factor its
  // peak into the cloth tint so portable glTF vertex channels stay in [0,1].
  const duvet = obj.getObjectByName("Duvet");
  const values = duvet.geometry.attributes.color.array;
  const peak = values.reduce((a, b) => Math.max(a, b), 1);
  for (let i = 0; i < values.length; i++) values[i] /= peak;
  duvet.material.color.multiplyScalar(peak);
  await writeFile(
    "assets/furniture/" + obj.name + ".glb",
    new Uint8Array(await new GLTFExporter().parseAsync(obj, { binary: true })),
  );
}
