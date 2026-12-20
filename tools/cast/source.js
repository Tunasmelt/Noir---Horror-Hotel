import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import * as T from "three";

const folder = resolve("tools/cast");
export const data =
  process.env.NOIR_DATA || folder + "/node_modules/makehuman-data/public/data";
if (!existsSync(data + "/models/human_full_size.json")) {
  execFileSync(
    process.platform === "win32" ? "npm.cmd" : "npm",
    ["ci", "--ignore-scripts", "--no-fund", "--no-audit", "--prefix", folder],
    { stdio: "inherit" },
  );
}
export const json = (p) => JSON.parse(readFileSync(data + "/" + p, "utf8"));
export const base = json("models/human_full_size.json");
const names = Object.keys(
  json("../../src/json/targets/target-list.json").targets,
).sort();
const binary = readFileSync(data + "/targets/targets.bin");
const targets = new Int16Array(
  binary.buffer,
  binary.byteOffset,
  binary.length / 2,
);
export function morph(changes) {
  const v = base.vertices.slice();
  for (const [name, weight] of Object.entries(changes)) {
    const i = names.indexOf(
      "data/targets/" +
        (name.includes("/") ? name : "macrodetails/" + name) +
        ".target",
    );
    if (i === -1) throw Error(name);
    for (let j = 0; j < v.length; j++)
      v[j] += weight * 0.001 * targets[i * v.length + j];
  }
  return Array.from({ length: v.length / 3 }, (_, j) =>
    new T.Vector3().fromArray(v, j * 3),
  );
}
export function fit(asset, body) {
  if (asset === base) return body;
  return asset.ref_vIdxs.map((indices, j) => {
    const point = new T.Vector3().fromArray(asset.offsets[j]);
    indices.forEach((k, a) =>
      point.addScaledVector(body[k], asset.weights[j][a]),
    );
    return point;
  });
}
