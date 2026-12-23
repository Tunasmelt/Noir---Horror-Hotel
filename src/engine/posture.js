import * as T from "three";
import { lean, leanAllowed } from "../../shared/lean.js";
import { blocked } from "../../shared/world.js";

// The intent eases in, but collision limits and action changes take effect now.
export function leanView() {
  let intent = 0, id, x, z;
  return (s, p, yaw, dt, reduced = false) => {
    if (id !== p.id || Math.hypot(x - p.x, z - p.z) > 1.8) intent = 0;
    id = p.id; x = p.x; z = p.z;
    const target = leanAllowed(p) ? T.MathUtils.clamp(p.lean || 0, -1, 1) : 0;
    intent = !leanAllowed(p) || reduced
      ? target : T.MathUtils.damp(intent, target, 15, dt);
    const offset = lean(s, p, yaw, intent);
    if (reduced) offset.roll = 0;
    return offset;
  };
}

export const lampMount = Object.freeze({ x: .105, y: -.1, z: -.06 });
const sample = new T.Vector3();
// The light source itself must not cross a wall even when the eye is clear.
export function safeLampOrigin(s, camera) {
  let scale = 0;
  for (let i = 1; i <= 8; i++) {
    const f = i / 8;
    sample.set(lampMount.x * f, lampMount.y * f, lampMount.z * f);
    camera.localToWorld(sample);
    if (blocked(s, sample.x, sample.z, .012)) break;
    scale = f;
  }
  return { x: lampMount.x * scale, y: lampMount.y * scale, z: lampMount.z * scale };
}

export function armPosture(left, right, pose, player) {
  if (!leanAllowed(player) || player.gesture || pose.inspection || pose.vaultHands ||
      pose.assist || pose.search || pose.help?.drop || pose.cover) return;
  const c = (pose.crouch || 0) * (1 - (pose.tuck || 0));
  const shift = (pose.lean?.shift || 0) * (1 - (pose.tuck || 0));
  left.position.x += .025 * c + .035 * shift;
  left.position.y += .045 * c;
  left.position.z += .04 * c;
  right.position.x -= .025 * c + .025 * shift;
  right.position.y += .025 * c;
  right.position.z += .025 * c;
}

// Rotate the torso around the spine's own pivot. The world-space right vector
// follows the player's actual view, not the character model's facing axis.
export function torsoLean(bones) {
  const spine = bones.Spine, head = bones.Head;
  const v = new T.Vector3(), base = new T.Vector3(), right = new T.Vector3();
  const axis = new T.Vector3(), localAxis = new T.Vector3(), q = new T.Quaternion();
  const parent = new T.Quaternion();
  return (p) => {
    const shift = p?.leanOffset?.shift || 0;
    if (!shift || !leanAllowed(p) || p.sheltering || p.gesture) return;
    right.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    axis.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
    head.getWorldPosition(v);
    spine.getWorldPosition(base);
    v.sub(base);
    const lateral = v.dot(right), radius = Math.hypot(v.y, lateral);
    if (radius < .1) return;
    const theta = T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(
      (lateral + shift * .72) / radius, -.98, .98)) -
      Math.atan2(lateral, v.y), -.52, .52);
    spine.parent.getWorldQuaternion(parent);
    localAxis.copy(axis).applyQuaternion(parent.invert());
    spine.quaternion.premultiply(q.setFromAxisAngle(localAxis, theta));
    head.parent.getWorldQuaternion(parent);
    localAxis.copy(axis).applyQuaternion(parent.invert());
    head.quaternion.premultiply(q.setFromAxisAngle(localAxis, -.65 * theta));
  };
}
