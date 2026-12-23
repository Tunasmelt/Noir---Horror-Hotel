import { ageMaterials } from "./weathering.js";
import * as T from "three";
// Keep the colour layer on Lite. Bump scales are in hotel world units.
export const finishes = {
  wood: [26, 0x483127, 0.0012],
  floor: [43, 0x433632, 0.002],
  paper: [8, 0x110e0b, 0.001],
  rug: [5, 0x080604, 0.002],
  tile: [59, 0x655a4c, 0.0026],
  stone: [16, 0x242834, 0.004],
  plaster: [6, 0x080808, 0.002],
  linen: [8, 0x0c0908, 0.001],
  brass: [50, 0xc9a056, 0.00045],
  marble: [74, 0x898778, 0.0009],
  enamel: [48, 0x766958, 0.002],
};
export function makeFinishes(lite) {
  const loader = new T.TextureLoader();
  function map(name, relief = false) {
    const tex = loader.load(
      "/finishes/" + name + (relief ? "-h" : "") + ".jpg",
    );
    if (!relief) tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = lite ? 1 : 4;
    return tex;
  }
  const mat = {
    iron: new T.MeshPhongMaterial({ color: 0x323a40, specular: 0x7b7c7e }),
  };
  for (const [name, [shininess, specular, bumpScale]] of Object.entries(
    finishes,
  )) {
    mat[name] = new T.MeshPhongMaterial({
      map: map(name),
      shininess,
      specular,
      ...(lite ? {} : { bumpScale, bumpMap: map(name, true) }),
    });
  }
  ageMaterials(mat, lite);
  return mat;
}
