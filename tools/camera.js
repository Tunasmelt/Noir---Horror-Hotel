// Repeatable staged renders in Vite using live game geometry, states, and controllers.
import * as T from "three";
import { footShadows } from "../src/engine/shadow.js";
import { hotel } from "../src/engine/hotel.js";
import { actor } from "../src/engine/actors.js";
import { start, action, resolve } from "../shared/match.js";
import { aimPoint } from "../shared/props.js";
import { hands } from "../src/engine/hands.js";
import { views } from "../src/views.js";
export async function cameraRig(lite = false, width = 864) {
  const renderer = new T.WebGLRenderer({
    antialias: !lite,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, Math.round((width * 9) / 16));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(75, 16 / 9, 0.05, 55);
  const update = hotel(scene, camera, renderer, lite),
    draw = hands(
      renderer,
      (e) => {
        throw e;
      },
      lite,
    );
  const a = await actor("Silencer", lite);
  await draw.equip("Detective");
  const feet = footShadows(a.scene);
  scene.add(a.scene, feet.group);
  return function frame({
    view = 2,
    dark = false,
    beam = false,
    cast = false,
    time = 0,
    mode = "Idle",
    stride = 0,
    first = false,
    interaction,
    depth = 4.74,
    lift = Number(beam),
    click = 0,
  } = {}) {
    const s = start([0, 1]),
      p = s.players[1];
    const [, x, z, yaw, pitch] =
      interaction === "file" ? ["File", -11, 3.47, 0, -0.29] : views[view];
    camera.position.set(x, 1.62, z);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    s.dark = dark ? 40 : 0;
    s.time = 889 - time;
    const lamp = {
      on: beam,
      power: beam ? 15 + 34 * lift : 0,
      x: 0,
      y: 0,
      raised: lift,
      press: click,
    };
    Object.assign(p, { x, z, yaw, light: beam });
    if (interaction) {
      action(s, p)?.[1]();
      resolve(s, time);
    }
    a.scene.visible = cast;
    a.scene.position.set(0.32, 0, depth);
    a.scene.rotation.y = -0.17;
    a.play(mode, 1 / 20, { stride }, camera.position);
    feet.refresh(cast);
    update(s, p, 12 + time, lamp);
    renderer.render(scene, camera);
    if (first) {
      const pose = { light: lamp, bob: 0, sway: 0, arc: 0, cover: 0, run: 0 };
      const point = aimPoint(s, p);
      if (point)
        pose.contact = camera.worldToLocal(
          new T.Vector3(point.x, point.y, point.z),
        );
      draw(p, time, 0.05, dark, pose);
    }
    return renderer.domElement.toDataURL("image/jpeg", 0.96).split(",")[1];
  };
}
