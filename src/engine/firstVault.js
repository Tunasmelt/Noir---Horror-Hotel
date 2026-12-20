import { Vector3, Matrix4, Quaternion, Euler, MathUtils } from "three";
import { ease } from "../../shared/props.js";
import { handPlant, vaultSurface } from "./vaultContact.js";
import { projectGrip } from "./grip.js";

// Keep player look input intact. Only the rendered camera follows the tuck.
export function vaultView(p, jump, pitch, reduced) {
  const t = p.vault?.t;
  const fold = t == null ? 0 : ease(0.035, 0.29, t) * (1 - ease(0.41, 0.74, t));
  const dip = reduced ? 0 : 0.255 * fold * (1 - ease(0.78, 1.28, -pitch));
  // Ease the landing at both ends without feeding the camera offset back to input.
  const landing = reduced ? 0 : jump.land * 0.092 - 0.052 * jump.land ** 2;
  return {
    pitch: pitch - dip,
    rise: jump.rise + landing - (reduced ? 0 : 0.22 * jump.lift),
  };
}
export function vaultHands(p, camera) {
  const v = p.vault;
  if (!vaultSurface(v)) return;
  const t = v.t;
  const load = ease(0.08, 0.255, t) * (1 - ease(0.415, 0.62, t));
  const stow = ease(0, 0.105, t) * (1 - ease(0.76, 1, t));
  const reflect = t >= 0.105 && t <= 0.76;
  const local = (side) => camera.worldToLocal(handPlant(p, side));
  return {
    load,
    stow,
    reflect,
    left: local("R"),
    right: local("L"),
    fov: camera.fov,
  };
}

// Plant in view-camera space. The two hands have separate depth and
// screen positions when the player turns during the crossing.
export function braceHands(v, left, right, pad, aspect) {
  const { load, stow, reflect } = v;
  right.position.y -= 0.59 * stow;
  if (!reflect) {
    left.position.y -= 0.43 * stow;
    return;
  }
  const target = (point) => {
    const depth = 0.61;
    if (point.z >= -0.09) return new Vector3(0, -0.77, -depth);
    const anchor = projectGrip(point, v.fov, depth);
    anchor.x = MathUtils.clamp(
      anchor.x,
      -0.36 * aspect - 0.18,
      0.36 * aspect + 0.18,
    );
    anchor.y = MathUtils.clamp(anchor.y, -0.76, 0.56);
    return anchor;
  };
  const a = target(v.left),
    b = target(v.right);
  const rotation = new Quaternion().setFromEuler(
    new Euler(0.39, -0.2, 0.27, "YXZ"),
  );
  const home = left.position.clone();
  home.y -= 0.43;
  left.position.lerpVectors(
    home,
    a.clone().sub(pad.clone().applyQuaternion(rotation)),
    load,
  );
  left.quaternion.slerp(rotation, load);
  const mirror = new Matrix4().makeScale(-1, 1, 1);
  mirror.setPosition((b.x + a.x) * load, (b.y - a.y) * load, 0);
  return { mirror, plant: load };
}
