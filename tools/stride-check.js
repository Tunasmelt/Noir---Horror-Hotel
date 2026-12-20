import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
console.log(
  "clip · min sole Y, max lowest sole Y, right ankle Z travel (metres)",
);
const names = [
  "Silencer",
  "Detective",
  "Journalist",
  "Hacker",
  "Medic",
  "Insider",
];
for (const name of names) {
  const b = readFileSync("public/models/" + name + ".glb");
  const { scene, animations } = await new GLTFLoader()
    .register(() => ({
      name: "test-texture",
      loadTexture: async () => new T.Texture(),
    }))
    .parseAsync(new Uint8Array(b).buffer, "");
  const mesh = scene.getObjectByName("Footwear"),
    v = new T.Vector3();
  const mixer = new T.AnimationMixer(scene);
  let counts = 0;
  const bound = new Set();
  scene.traverse((m) => {
    if (m.isSkinnedMesh) {
      counts += m.geometry.index.count / 3;
      const { skinIndex, skinWeight } = m.geometry.attributes;
      for (let j = 0; j < skinIndex.array.length; j++)
        if (skinWeight.array[j] > 0.001)
          bound.add(m.skeleton.bones[skinIndex.array[j]].name);
    }
  });
  const missing = mesh.skeleton.bones
    .filter((b) => !bound.has(b.name))
    .map((b) => b.name);
  console.log(
    name,
    counts,
    "triangles ·",
    bound.size,
    "weighted joints",
    missing,
  );
  for (const a of animations) {
    const action = mixer.clipAction(a).play();
    const ys = [],
      zs = [];
    for (let i = 0; i < 36; i++) {
      mixer.setTime((i / 36) * a.duration);
      scene.updateMatrixWorld(true);
      let low = 10;
      for (let j = 0; j < mesh.geometry.attributes.position.count; j++) {
        mesh.getVertexPosition(j, v);
        low = Math.min(low, v.y);
      }
      ys.push(low);
      const foot = scene.getObjectByName("FootR");
      zs.push(foot.getWorldPosition(v).z);
    }
    console.log(
      a.name,
      ...[
        Math.min(...ys),
        Math.max(...ys),
        Math.max(...zs) - Math.min(...zs),
      ].map((x) => x.toFixed(3)),
    );
    action.stop();
  }
}
