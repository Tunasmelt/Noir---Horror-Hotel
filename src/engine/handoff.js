import * as T from "three";
import { gesture } from "../../shared/gestures.js";
import { ease } from "../../shared/props.js";

// Re-use the unique world mesh on observers. Only the awarded actor can
// carry it. The owner sees the separate first-person gesture instead.
export function handoff() {
  const wrist = new T.Vector3(),
    pad = new T.Vector3(),
    offset = new T.Vector3();
  return (mesh, player, actor, cell) => {
    if (
      !mesh ||
      !player.gesture?.collected ||
      player.out ||
      player.caught ||
      player.hidden != null ||
      player.vault
    )
      return;
    const t = gesture(player).progress;
    if (t < 0.4 || t >= 0.94) return;
    const lift = ease(0.4, 0.47, t),
      stow = ease(0.83, 0.94, t);
    actor.getObjectByName("HandR").getWorldPosition(wrist);
    actor.getObjectByName("Middle2R").getWorldPosition(pad);
    wrist.lerp(pad, 0.76);
    mesh.visible = true;
    mesh.rotation.set(
      -0.25 * lift,
      mesh.rotation.y +
        Math.atan2(
          Math.sin(player.yaw - mesh.rotation.y),
          Math.cos(player.yaw - mesh.rotation.y),
        ) *
          lift,
      0.12 * lift,
      "YXZ",
    );
    mesh.scale.setScalar(1 - stow);
    offset
      .set(cell ? -0.078 : -0.192, cell ? 0.116 : 0.248, cell ? 0.054 : 0.027)
      .applyQuaternion(mesh.quaternion)
      .multiplyScalar(1 - stow);
    mesh.position.lerp(wrist.sub(offset), lift);
  };
}
