import { readFileSync } from "node:fs";
import { placements } from "../shared/placements.js";
import { prop } from "../src/engine/props.js";
export function checkAssets() {
  const { models, placements: saved } = JSON.parse(
    readFileSync(new URL("../assets/catalogue.json", import.meta.url), "utf8"),
  );
  if (JSON.stringify(saved) !== JSON.stringify(placements))
    throw Error("Placements changed. Run npm run props.");
  if (new Set(placements.map((p) => p.id)).size !== placements.length)
    throw Error("Duplicate placement id");
  for (const name of new Set(placements.map((p) => p.model))) {
    const row = models.find((m) => m.name === name);
    if (!row || row.file !== "assets/props/" + name + ".glb")
      throw Error("Missing " + name);
    const file = readFileSync(new URL("../" + row.file, import.meta.url));
    if (
      file.toString("ascii", 0, 4) !== "glTF" ||
      file.readUInt32LE(8) !== file.length ||
      prop(name).geometry.attributes.position.count !== 3 * row.triangles
    )
      throw Error("Stale or corrupt model " + name);
  }
  return models.length;
}
export default function assetCheck() {
  return {
    name: "noir-asset-check",
    apply: "build",
    buildStart() {
      this.info("Verified " + checkAssets() + " prop exports");
    },
  };
}
