import * as T from "three";
import { floorElevation } from "./footPlacement.js";
// Small contact shadows keep feet readable even outside the flashlight cone.
export function contactShadow() {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d"),
    g = ctx.createRadialGradient(48, 48, 1, 48, 48, 48);
  g.addColorStop(0, "#100909c9");
  g.addColorStop(0.54, "#0b070658");
  g.addColorStop(1, "#00000000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1.14, 0.86),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// A contact patch under each shoe follows the animated ankle and toe.
// Local positions below the root are world coordinates in the hotel.
export function footShadows(model) {
  const group = new T.Group();
  const left = contactShadow();
  const right = left.clone();
  right.material = left.material.clone();
  group.add(left, right);
  const feet = ["L", "R"].map((s, i) => ({
    ankle: model.getObjectByName("Foot" + s),
    toe: model.getObjectByName("Toe" + s),
    patch: group.children[i],
  }));
  const at = new T.Vector3(),
    tip = new T.Vector3();
  function refresh(visible, placement) {
    group.visible = visible;
    if (!visible) return;
    const scale = model.scale.x;
    for (const [i, { ankle, toe, patch }] of feet.entries()) {
      ankle.getWorldPosition(at);
      toe.getWorldPosition(tip);
      const lift = placement ? placement[i].lift : Math.max(
        0,
        Math.min(at.y / scale - 0.11, tip.y / scale - 0.045),
      );
      const strength = 1 - T.MathUtils.smoothstep(lift, 0.008, 0.23);
      patch.material.opacity = 0.92 * strength;
      patch.visible = strength > 0.01;
      const x=(at.x+tip.x)*.5,z=(at.z+tip.z)*.5;
      patch.position.set(x, placement ? floorElevation(x,z)+.004 : .035, z);
      patch.rotation.set(
        -Math.PI / 2,
        Math.atan2(tip.x - at.x, tip.z - at.z),
        0,
        "YXZ",
      );
      patch.scale.set(0.29 * scale, 0.65 * scale, 1);
    }
  }
  return { group, refresh };
}

// Anchor the shadow map to a physical lamp ahead of the viewer. Its selection
// depends only on the camera, including when another player is hidden.
export function ceilingKey(scene, camera, lamps) {
  const light = new T.SpotLight(0xffc48a, 0, 6.8, 1.06, 0.65);
  light.name = "Ceiling key";
  light.castShadow = true;
  light.shadow.mapSize.set(768, 768);
  light.shadow.camera.near = 0.14;
  light.shadow.normalBias = 0.014;
  light.shadow.bias = -0.00023;
  light.shadow.radius = 2.5;
  scene.add(light, light.target);
  const fixtures = lamps.filter(([, y, , , f]) => f >= 13 && y > 2);
  const focus = new T.Vector3();
  let current, previous;
  return (power, t, gallery = 1) => {
    const dt = previous == null ? 0.1 : T.MathUtils.clamp(t - previous, 0, 0.1);
    previous = t;
    camera.getWorldDirection(focus).multiplyScalar(4).add(camera.position);
    let nearest,
      score = 5.6;
    for (const a of fixtures) {
      const distance =
        Math.hypot(focus.x - a[0], focus.z - a[2]) - (current === a ? 0.6 : 0);
      if (distance < score) {
        score = distance;
        nearest = a;
      }
    }
    if (current !== nearest) {
      light.intensity = Math.max(0, light.intensity - dt * 100);
      if (!light.intensity) current = nearest;
    }
    if (current && power) {
      const [x, y, z, c] = current;
      light.position.set(x, y, z);
      light.color.set(c);
      light.target.position.set(x, 0, z);
      if (current === nearest)
        light.intensity = T.MathUtils.damp(
          light.intensity,
          49 * power * (Math.abs(x) < 4 && z > -2 && z < 10 ? gallery : 1),
          12,
          dt,
        );
    } else light.intensity = 0;
    light.shadow.autoUpdate = light.intensity > 0;
    return current;
  };
}
