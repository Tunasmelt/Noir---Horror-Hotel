import { actor } from "./actors.js";
import { footShadows } from "./shadow.js";
import { disposeScene } from "./dispose.js";
import { arc } from "../../shared/vault.js";
// Strip triangles once on a private rig. The two detailed wrists are in the hand pass.
export function cropBody(scene) {
  scene.scale.setScalar(1);
  const tips = scene.getObjectByName("Strands");
  if (tips) tips.visible = false;
  for (const m of scene.children.filter((o) => o.isMesh)) {
    if (
      !/^(Tailoring|Footwear|Skin|Blouse|Uniform|Jacket|Trousers|Overcoat|Shin[LR]_)/.test(
        m.name,
      )
    ) {
      m.visible = false;
      continue;
    }
    const g = m.geometry,
      { position, skinIndex, skinWeight } = g.attributes;
    const keep = new Uint8Array(position.count);
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) >= 1.37) continue;
      const height = position.getY(i);
      position.setZ(
        i,
        position.getZ(i) -
          Math.max(0, Math.min(1, (height - 0.22) / 0.9)) * 0.221,
      );
      let arm = 0;
      for (let j = 0; j < 4; j++)
        if (
          /Arm|Forearm|Hand|Thumb|Index|Middle|Ring|Little/.test(
            m.skeleton.bones[skinIndex.getComponent(i, j)].name,
          )
        )
          arm += skinWeight.getComponent(i, j);
      keep[i] = +(arm < 0.26);
    }
    const indices = g.index?.array ?? Array.from(keep, (_, i) => i),
      chosen = [];
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2];
      if (keep[a] && keep[b] && keep[c]) chosen.push(a, b, c);
    }
    g.setIndex(chosen);
    m.visible = chosen.length > 0;
    m.castShadow = false;
    m.material.onBeforeCompile = (shader) => {
      shader.uniforms.bodyFill = m.userData.fill;
      shader.fragmentShader =
        "uniform float bodyFill;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          "float sideLight=max(0.,dot(normal, normalize(vec3(-.73,.42,.55)))); outgoingLight+=bodyFill*(diffuseColor.rgb*vec3(.86,.72,.59)*(.5+sideLight)+vec3(.16,.132,.105)*pow(sideLight,4.));\n#include <opaque_fragment>",
        );
    };
    m.userData.fill = { value: 1 };
    m.material.needsUpdate = true;
  }
}
export const bodyVisible = (p, pitch, cover) =>
  pitch < -0.61 &&
  !cover &&
  !p.camera &&
  !p.caught &&
  !p.out &&
  p.hidden == null &&
  !(p.injured && p.low);
export function positionBody(a, p, yaw, dt, reduced) {
  const back = 0.211 + (p.low ? 0.048 : 0) + 0.045 * (p.boost || 0);
  a.scene.position.set(
    p.x + back * Math.sin(yaw),
    1.29 * arc(p),
    p.z + back * Math.cos(yaw),
  );
  const bodyTurn = a.steer({ ...p, yaw }, dt, reduced);
  const drift = bodyTurn.angle - yaw - Math.PI;
  a.scene.rotation.y =
    yaw +
    Math.PI +
    Math.max(
      -0.53,
      Math.min(0.53, Math.atan2(Math.sin(drift), Math.cos(drift))),
    );
  a.play(p.motion || "Idle", dt, { ...p, bodyTurn }, null, reduced);
  // Compensate for the forward spine pitch in the sprint capture. Keep the
  // cut collar behind the eye without changing either ankle or the camera.
  const spine = a.scene.getObjectByName("Spine");
  const lean = Math.max(0, spine.rotation.x);
  spine.rotation.x -= Math.min(0.45, lean + 0.32) * (p.boost || 0);
}
export function localBody(scene, lite, fail) {
  let requestID = 0,
    requested,
    current,
    disposed = false;
  function clear() {
    if (!current) return;
    scene.remove(current.scene, current.feet.group);
    disposeScene(current.scene);
    disposeScene(current.feet.group);
    current = null;
  }
  async function load(role) {
    requested = role;
    const revision = ++requestID;
    try {
      const a = await actor(role, lite);
      if (disposed || revision !== requestID || requested !== role)
        return disposeScene(a.scene);
      cropBody(a.scene);
      a.feet = footShadows(a.scene);
      a.scene.visible = a.feet.group.visible = false;
      scene.add(a.scene, a.feet.group);
      current = a;
    } catch (e) {
      if (!disposed && revision === requestID && requested === role) fail(e);
    }
  }
  return {
    update(p, yaw, pitch, pose, dt) {
      const role = p.appearance || p.role,
        show =
          !pose.search && !pose.help?.drop && bodyVisible(p, pitch, pose.cover);
      if (role !== requested) {
        clear();
        requested = null;
        if (pitch < -0.25) load(role);
      }
      if (!current) return;
      current.scene.visible = show;
      current.feet.group.visible = show && !p.vault;
      if (show) {
        for (const m of current.scene.children)
          if (m.isMesh && m.visible)
            m.userData.fill.value = pose.light.on ? 1 : 0.13;
        positionBody(current, p, yaw, dt, pose.reduced);
        current.feet.refresh(!p.vault);
      }
    },
    dispose() {
      disposed = true;
      clear();
    },
  };
}
