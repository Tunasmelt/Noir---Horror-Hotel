import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { readFile } from "node:fs/promises";
export const roles = [
  "Detective",
  "Journalist",
  "Medic",
  "Hacker",
  "Insider",
  "Silencer",
];
export async function loadCast(name, folder = "models") {
  const bytes = await readFile("public/" + folder + "/" + name + ".glb");
  const { scene, animations } = await new GLTFLoader()
    .register(() => ({
      name: "headless",
      loadTexture: async () => new T.Texture(),
    }))
    .parseAsync(new Uint8Array(bytes).buffer, "");
  scene.updateMatrixWorld(true);
  const bones = Object.fromEntries(
    scene
      .getObjectByProperty("isSkinnedMesh", true)
      .skeleton.bones.map((b) => [b.name, b]),
  );
  return { scene, bones, animations };
}
