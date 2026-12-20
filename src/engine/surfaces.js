import { complexion } from "./skin.js";
import * as T from "three";
// Height in red, micro-roughness in green. Hair grain follows the cards' V axis.
export function grain(hair = false) {
  const n = 128,
    pixels = new Uint8Array(n * n * 4);
  let seed = 123456;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const strand = Array.from({ length: n }, noise);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const value = hair ? 0.82 * strand[x] + 0.18 * noise() : noise();
      pixels.set([255 * value, 185 + 65 * value, 0, 255], (y * n + x) * 4);
    }
  const map = new T.DataTexture(pixels, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(hair ? 4 : 16, hair ? 2 : 16);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
export function surfaces(scene, lite) {
  for (const key of ["Skin", "Hair", "Brow", "Lashes", "Iris"]) {
    const mesh = scene.getObjectByName(key);
    if (!mesh) continue;
    const mat = mesh.material;
    if (key === "Iris") {
      mat.roughness = 0.24;
      mat.color.multiplyScalar(1.26);
      if (!lite) {
        const eye = new T.MeshPhysicalMaterial();
        T.MeshStandardMaterial.prototype.copy.call(eye, mat);
        eye.clearcoat = 0.68;
        eye.clearcoatRoughness = 0.14;
        eye.specularIntensity = 1.1;
        eye.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `float catchLight=pow(max(0.,dot(normalize(normal),normalize(vec3(.24,.31,1.)))),85.);
          outgoingLight+=vec3(1.,.94,.85)*catchLight*min(.62,length(reflectedLight.directDiffuse)*1.9);
          #include <opaque_fragment>`,
          );
        };
        mesh.material = eye;
        mat.dispose();
      }
      continue;
    }
    if (key === "Skin") {
      complexion(mesh, lite);
      continue;
    }

    mat.alphaToCoverage = !lite;
    mat.alphaTest = Math.max(0.14, mat.alphaTest * 0.86);
    if (key === "Brow" || key === "Lashes") continue;
    mat.roughness = 0.64;
    if (!lite) {
      mat.roughnessMap = mat.bumpMap = grain(true);
      mat.bumpScale = 0.00058;
      const fiber = new T.MeshPhysicalMaterial();
      T.MeshStandardMaterial.prototype.copy.call(fiber, mat);
      fiber.sheen = 0.43;
      fiber.sheenColor.set(0x987865);
      fiber.sheenRoughness = 0.56;
      mesh.material = fiber;
      mat.dispose();
    }
  }
}
