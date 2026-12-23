import { actor } from "./actors.js";
import { footPlacement } from "./footPlacement.js";
import { footShadows } from "./shadow.js";
import { disposeScene } from "./dispose.js";
import { arc } from "../../shared/vault.js";
import { clipClothing, fitKnees } from "./bodyClothing.js";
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
    m.visible = clipClothing(m);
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
  scene.userData.updateLocalKnees = fitKnees(scene);
}
export const bodyVisible = (p, pitch, cover) =>
  pitch < -0.61 &&
  !cover &&
  !p.camera &&
  !p.caught &&
  !p.out &&
  p.hidden == null &&
  !(p.injured && p.low);
export function positionBody(a, p, yaw, dt, reduced, leanOffset, state, reentry = false) {
  const last = a.localPose;
  const cut = reentry || last && (last.id !== p.id || last.role !== p.role ||
    last.appearance !== p.appearance || Math.hypot(p.x-last.x,p.z-last.z)>1.8);
  a.localPose = {id:p.id,role:p.role,appearance:p.appearance,x:p.x,z:p.z};
  a.localFeet ??= footPlacement(a.scene);
  if (cut) {
    a.resetPose();
    a.localFeet.reset();
  }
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
  a.play(p.motion || "Idle", dt, { ...p, bodyTurn, leanOffset, firstPersonBody:true }, null, reduced);
  // Compensate for the forward spine pitch in the sprint capture. Keep the
  // cut collar behind the eye without changing either ankle or the camera.
  const spine = a.scene.getObjectByName("Spine");
  const lean = Math.max(0, spine.rotation.x);
  spine.rotation.x -= Math.min(0.45, lean + 0.32) * (p.boost || 0);
  const placement = a.localFeet(p,reduced,state);
  a.scene.userData.updateLocalKnees?.();
  return placement;
}
export function localBody(scene, lite, fail) {
  let requestID = 0,
    requested,
    current,
    disposed = false,
    wasVisible = false;
  function clear() {
    if (!current) return;
    scene.remove(current.scene, current.feet.group);
    disposeScene(current.scene);
    disposeScene(current.feet.group);
    current = null;
    wasVisible = false;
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
    update(p, yaw, pitch, pose, dt, state) {
      const role = p.appearance || p.role,
        show =
          !pose.search && !pose.help?.drop && bodyVisible(p, pitch, pose.cover);
      if (role !== requested) {
        clear();
        requested = null;
        if (pitch < -0.25) load(role);
      }
      if (!current) return false;
      current.scene.visible = show;
      current.feet.group.visible = show && !p.vault;
      if (show) {
        for (const m of current.scene.children)
          if (m.isMesh && m.visible)
            m.userData.fill.value = pose.light.on ? 1 : 0.13;
        const placement=positionBody(current, p, yaw, dt, pose.reduced, pose.lean, state, !wasVisible);
        current.feet.refresh(!p.vault, placement);
      }
      wasVisible=show;
      return show;
    },
    dispose() {
      disposed = true;
      clear();
    },
  };
}
