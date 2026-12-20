import { Vector3, Matrix4, Quaternion, Euler, MathUtils } from "three";
import { gesture, durations } from "../../shared/gestures.js";
import { ease } from "../../shared/props.js";
import { projectGrip } from "./grip.js";

// Follow the helper's knee bend without moving the collision capsule.
export function assistView() {
  let bend = 0,
    owner;
  return (p, dt, reduced) => {
    if (
      owner !== p.id ||
      reduced ||
      p.out ||
      p.camera ||
      p.vault ||
      p.cover ||
      p.caught
    )
      bend = 0;
    owner = p.id;
    if (!reduced && p.gesture?.partner != null && !p.hunter && !p.caught) {
      const t = durations.assist - p.gesture.remaining;
      bend = ease(0, 0.36, t) * (1 - ease(0.41, 0.81, t));
    } else bend = Math.max(0, bend - dt / 0.22);
    const r = p.reaction;
    return {
      drop: 0.31 * bend,
      pitch:
        reduced || !r
          ? 0
          : (r.capture ? -0.09 : 0.13) *
            Math.sin(Math.PI * Math.min(1, r.age / 0.54)),
      returning: r && !r.capture ? 1 - ease(0, 0.32, r.age) : 0,
    };
  };
}

// The local receiver has a cropped body. Use the current eye height and
// facing to provide the same two-sided approach as the remote shoulder rig.
export function incomingGrip(p, a, height) {
  const x = p.x - a.x,
    z = p.z - a.z,
    d = Math.hypot(x, z) || 1;
  return {
    x: p.x - (0.1 * x) / d,
    y: height - 0.27,
    z: p.z - (0.1 * z) / d,
    lateral: { x: (0.167 * z) / d, z: (-0.167 * x) / d },
  };
}

export function assistPoints(camera, point) {
  if (!point?.lateral) return;
  const local = (sign) =>
    camera.worldToLocal(
      new Vector3(
        point.x + sign * point.lateral.x,
        point.y,
        point.z + sign * point.lateral.z,
      ),
    );
  const left = local(1),
    right = local(-1);
  if (left.z >= -0.09 || right.z >= -0.09) return;
  return { left, right, fov: camera.fov };
}

export function assistFrame(p, points, pads, aspect) {
  if (!points) return;
  const g = gesture(p),
    contact = g.reach;
  const project = (x) => {
    const v = projectGrip(x, points.fov);
    v.x = MathUtils.clamp(v.x, -0.33 * aspect - 0.13, 0.33 * aspect + 0.13);
    v.y = MathUtils.clamp(v.y, -0.55, 0.36);
    return v;
  };
  const left = project(points.left),
    right = project(points.right);
  const curl = g.grip;
  const rotation = new Quaternion().setFromEuler(
    new Euler(0.17 + 0.16 * contact, -0.33, -0.19 + g.twist, "YXZ"),
  );
  const pad = pads[p.hunter ? 1 : 0];
  const wrist = left.clone().sub(pad.clone().applyQuaternion(rotation));
  // Reflection includes both projected lateral offset and height difference.
  const mirror = new Matrix4().makeScale(-1, 1, 1);
  mirror.setPosition(
    (left.x + right.x) * contact,
    (right.y - left.y) * contact,
    0,
  );
  return {
    paired: true,
    wrist,
    rotation,
    curl,
    contact,
    mix: g.support,
    mirror: g.support > 0.07 ? mirror : null,
  };
}
