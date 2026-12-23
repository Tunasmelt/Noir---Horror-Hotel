import { oppositeGrip } from "./contact.js";
import * as T from "three";
import { ease, doorPose, doorFraction, latchEnd } from "../../shared/props.js";
import { gesture } from "../../shared/gestures.js";

// A point in world camera space and its view-model equivalent must occupy
// exactly the same screen coordinates even as the sprint field of view changes.
export function projectGrip(point, worldFov, depth = 0.59) {
  const scale =
    Math.tan((29 * Math.PI) / 180) / Math.tan((worldFov * Math.PI) / 360);
  return new T.Vector3(
    (point.x * scale * depth) / -point.z,
    (point.y * scale * depth) / -point.z,
    -depth,
  );
}
export function gripFrame(p, pose, aspect, thumbPad, indexPad, wrapPad) {
  const g = gesture(p),
    u = g.progress;
  const file = p.gesture?.record != null,
    cell = p.gesture?.cell != null;
  const collect = file || cell;
  const confirmed = collect && p.gesture.collected;
  const anchor = confirmed && pose.pickupAnchor;
  if (!pose.contact && !anchor) return;
  const point = anchor?.point || pose.contact;
  const fov = anchor?.fov || pose.fov || 75;
  const center = projectGrip(
    point,
    fov,
    p.gesture?.station === "phone"
      ? 0.71 - 0.153 * (pose.phoneLift || 0)
      : 0.59,
  );
  const turn = (anchor?.turn || pose.orientation)?.clone() || new T.Quaternion();
  // Keep the object's image size and near edge under the curved thumb.
  const depth = Math.max(0.22, -point.z);
  let size =
    ((0.59 / depth) * Math.tan((29 * Math.PI) / 180)) /
    Math.tan((fov * Math.PI) / 360);
  const travel = confirmed ? ease(0.4, 0.71, u) : 0;
  const pocket = confirmed ? ease(0.71, 0.91, u) : 0;
  const carry = new T.Vector3(
    aspect < 0.8 ? 0.018 : -Math.min(0.094, 0.084 * aspect),
    -0.058,
    -0.525,
  );
  const handSize = Math.min(file ? 0.63 : 0.84, aspect * (file ? 0.83 : 1.94));
  if (collect) {
    center.lerp(carry, travel);
    center.y += 0.05 * Math.sin(travel * Math.PI) - 0.62 * pocket;
    center.x -= Math.min(aspect * 0.13, 0.156) * pocket;
    center.z += 0.08 * pocket;
    turn.slerp(
      new T.Quaternion().setFromEuler(
        new T.Euler(-0.16 - 0.44 * pocket, 0.2, 0.095 + 0.35 * pocket),
      ),
      travel,
    );
    size += (handSize - size) * travel;
  }
  const inspection = pose.inspection;
  if (confirmed && inspection) {
    const { mix, spin = 0, tip = 0 } = inspection;
    center.x *= 1 - 0.95 * mix;
    center.y += mix * (file ? 0.031 : 0.066);
    // Reserve the top and bottom HUD bands for the entire rotation arc,
    // including the extended memo. Keep both grip offsets in model space.
    if (file) center.z -= mix * Math.min(.225, .31 * aspect);
    size *=
      1 +
      mix *
        (file ? (aspect < 0.8 ? 0.012 : -0.083) : Math.min(0.52, aspect * 2.02 - 1));
    const orientation = new T.Quaternion().setFromEuler(
      new T.Euler(0.025 + tip, 0.035 + spin, -0.032, "YXZ"),
    );
    turn.slerp(orientation, mix);
  }
  // Magnify by moving along the sight line. Cap physical thickness so
  // inspection never forces a battery through the backing fingers.
  if (collect && size > (file ? 0.63 : 0.84)) {
    const limit = file ? 0.63 : 0.84;
    center.multiplyScalar(limit / size);
    size = limit;
  }
  // Tight-space transfer uses the same image ray and re-solves the pad after
  // fitting the carried proxy. Exact contact on the award frame is unchanged.
  if (confirmed && travel > 0 && pose.clearance) {
    const fit = pose.clearance.carry(center,size,file?"record":"cell");
    if (fit < .32) return; // no safe near-plane assembly in this exceptional cut
    center.multiplyScalar(fit);
    size *= fit;
  }
  const grip = center.clone();
  const assisting = p.gesture?.partner != null;
  if (assisting) {
    const half = Math.min(
      0.104,
      0.105 * aspect,
      (0.145 * 0.59) / Math.max(0.6, depth),
    );
    grip.x -= half;
    grip.y += 0.013 * g.support;
    grip.z += 0.023;
  }
  if (collect) {
    grip.add(
      new T.Vector3(
        file ? -0.201 : -0.087,
        file ? -0.026 : 0.031,
        file ? 0.031 : 0.056,
      )
        .multiplyScalar(size)
        .applyQuaternion(turn),
    );
  }
  if (collect)
    grip.add(new T.Vector3(0, 0, file ? 0.0136 : 0.015).applyQuaternion(turn));
  const contact = collect ? ease(0, 0.38, u) * (1 - ease(0.925, 1, u)) : g.reach;
  const curl = collect
    ? ease(0.28, 0.4, u) * (1 - ease(0.925, 1, u)) * (file ? 0.48 : 0.93)
    : g.grip;
  const hardware =
    ["phone", "breaker"].includes(p.gesture?.station) ||
    (p.gesture?.door != null && !p.gesture.returnCatch) ||
    p.gesture?.fixture != null;
  const horizontal = hardware && !p.gesture?.fixture?.startsWith("ward");
  const rotation = horizontal
    ? new T.Quaternion().setFromEuler(
        new T.Euler(
          pose.leverRoll == null ? -0.194 : 0.21,
          pose.leverRoll == null ? -0.345 : -0.57,
          (pose.leverRoll == null ? 0.191 + g.twist : 0.64) +
            (pose.gripRoll || 0),
          "YXZ",
        ),
      )
    : hardware
      ? new T.Quaternion().setFromEuler(
          new T.Euler(0.16, -0.84, -0.12 + g.twist, "YXZ"),
        )
      : p.gesture?.returnCatch ||
          p.gesture?.kind === "operate" ||
          p.gesture?.bell ||
          p.gesture?.timer
        ? new T.Quaternion().setFromEuler(new T.Euler(0.38, -0.94, 0.14, "YXZ"))
        : collect
          ? turn
              .clone()
              .multiply(
                new T.Quaternion().setFromEuler(
                  file
                    ? new T.Euler(-0.043, -0.412, 1.757)
                    : new T.Euler(0.624, -0.202, 1.766),
                ),
              )
          : new T.Quaternion().setFromEuler(
              new T.Euler(0.22, -0.43, -0.64 + g.twist),
            );
  if (horizontal && pose.leverRoll != null) {
    // Turn in the image plane before solving the wrist around its grip pad.
    const half = pose.leverRoll * 0.5;
    rotation.premultiply(
      new T.Quaternion(0, 0, Math.sin(half), Math.cos(half)),
    );
  }
  const pad =
    horizontal && wrapPad?.horizontal
      ? wrapPad.horizontal
      : hardware && wrapPad
        ? wrapPad
        : (p.gesture?.returnCatch ||
              p.gesture?.kind === "operate" ||
              p.gesture?.bell ||
              p.gesture?.timer) &&
            indexPad
          ? indexPad
          : collect
            ? (thumbPad?.(curl) ??
              new T.Vector3(
                0.085 + 0.022 * curl,
                -0.069 + 0.016 * curl,
                -0.038 + 0.018 * curl,
              ))
            : new T.Vector3(
                0.038,
                -0.009 - 0.025 * curl,
                -0.112 + 0.029 * curl,
              );
  const wrist = grip.clone().sub(pad.clone().applyQuaternion(rotation));
  const mix = assisting ? g.support : confirmed ? inspection?.mix || 0 : 0;
  return {
    mix,
    horizontal,
    mirror: mix >= 0.33 ? oppositeGrip({ turn, center, mix }) : null,
    center,
    turn,
    size,
    grip,
    rotation,
    pad,
    wrist,
    contact,
    curl,
    collect,
    item: file ? "record" : cell ? "cell" : undefined,
    show: !!confirmed && u < 0.92,
    origin: file ? 0.28 : 0.108,
  };
}
export function leverRoll(s, g, camera, local) {
  const i = g.door,
    end = latchEnd(i);
  const panel = doorPose(i, doorFraction(s, i), s.hinges?.[i]);
  const c = Math.cos(panel.angle),
    d = Math.sin(panel.angle);
  const pivot = camera.worldToLocal(
    new T.Vector3(
      panel.x + g.side * 0.226 * c + end * 0.72 * d,
      1.04,
      panel.z - g.side * 0.226 * d + end * 0.72 * c,
    ),
  );
  if (pivot.z >= -0.1) return 0;
  const sign = g.side * end;
  const x = sign * (local.x / -local.z - pivot.x / -pivot.z);
  const y = sign * (local.y / -local.z - pivot.y / -pivot.z);
  // Avoid flipping the arm when the receding handle turns edge-on.
  return T.MathUtils.clamp(Math.atan2(y, Math.max(0.035, x)), -0.62, 0.62);
}
export function setContact(p, pose, camera, target, model, state) {
  pose.fov = camera.fov;
  if (!target) return;
  pose.gripRoll = target.roll || 0;
  pose.phoneLift = target.mix || 0;
  const local = camera.worldToLocal(
    new T.Vector3(target.x, target.y, target.z),
  );
  const check = !p.gesture?.collected || pose.pickupFirstAward;
  pose.reachBlocked = check && pose.clearance && !pose.clearance.target(target);
  if (local.z < -0.1 && !pose.reachBlocked) {
    pose.contact = local;
    if (state && p.gesture?.door != null && !p.gesture.returnCatch)
      pose.leverRoll = leverRoll(state, p.gesture, camera, local);
  }
  if (model) {
    pose.object = model;
    pose.orientation = camera.quaternion
      .clone()
      .invert()
      .multiply(model.quaternion);
  }
}
