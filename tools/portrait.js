import * as T from "three";
import { actor } from "../src/engine/actors.js";
export async function cameraRig(lite = false) {
  const renderer = new T.WebGLRenderer({
    antialias: !lite,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(480, 480);
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-0.172, 0.172, 0.172, -0.172, 0.01, 6);
  scene.background = new T.Color(0x23232b);
  for (const [x, y, z, c, k] of [
    [3, 4, 5, 0xffdfbd, 2.4],
    [-4, 3, -3, 0xffbb73, 3.7],
    [-3, 1, 3, 0xb1cdff, 0.98],
  ]) {
    const l = new T.DirectionalLight(c, k);
    l.position.set(x, y, z);
    scene.add(l);
  }
  let name, a;
  return async function ({
    role = "Detective",
    expression = "Idle",
    ticks = 11,
  }) {
    if (role !== name) {
      if (a) scene.remove(a.scene);
      a = await actor(role, lite);
      name = role;
      scene.add(a.scene);
    }
    a.scene.rotation.y = -0.15;
    for (let i = 0; i < ticks; i++)
      a.play("Idle", 0.04, { expression }, new T.Vector3(0.18, 1.68, 2));
    const head = a.scene
      .getObjectByName("Head")
      .getWorldPosition(new T.Vector3());
    cam.position.set(head.x, head.y + 0.02, 4);
    renderer.render(scene, cam);
    return renderer.domElement.toDataURL("image/jpeg", 0.96).split(",")[1];
  };
}
