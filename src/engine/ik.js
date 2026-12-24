import { Vector3 as V, Quaternion as Q, MathUtils } from "three";
const pos = (b) => b.getWorldPosition(new V());
const world = (b) => b.getWorldQuaternion(new Q());
export function turn(b, from, to) {
  const parent = world(b.parent);
  const delta = new Q().setFromUnitVectors(from.normalize(), to.normalize());
  b.quaternion
    .premultiply(parent.clone().invert().multiply(delta).multiply(parent))
    .normalize();
}
// Two rigid links. Solve in world space and convert each rotation back to the parent frame.
export function solve(a, b, end, goal, pole, weight = 1, level = false) {
  const A = pos(a),
    B = pos(b),
    C = pos(end),
    u = A.distanceTo(B),
    v = B.distanceTo(C);
  const qA = a.quaternion.clone(),
    qB = b.quaternion.clone(),
    qC = level && world(end);
  const dir = goal.clone().sub(A);
  if (dir.lengthSq() < 1e-8) return;
  const d = MathUtils.clamp(
    dir.length(),
    Math.abs(u - v) + 0.0001,
    u + v - 0.0001,
  );
  dir.normalize();
  const axis = pole.clone().addScaledVector(dir, -dir.dot(pole));
  if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0).addScaledVector(dir, -dir.x);
  if (axis.lengthSq() < 1e-6) return;
  const along = (u * u - v * v + d * d) / (2 * d);
  const middle = dir
    .clone()
    .multiplyScalar(along)
    .addScaledVector(
      axis.normalize(),
      Math.sqrt(Math.max(0, u * u - along * along)),
    );
  turn(a, B.sub(A), middle.clone());
  turn(b, pos(end).sub(pos(b)), dir.multiplyScalar(d).sub(middle));
  a.quaternion.slerp(qA, 1 - weight);
  b.quaternion.slerp(qB, 1 - weight);
  if (level) end.quaternion.copy(world(end.parent).invert().multiply(qC));
}
// Bring the shoulder over the working hand. A single lead foot steps in,
// while the back ankle stays planted. Keep the shared player transform fixed.
function braceForContact(scene, bones, local, w, orientation, p) {
  const clamp = MathUtils.clamp;
  const d = Math.hypot(local.x, local.z);
  if (
    d < (p.gesture?.target?.lateral ? 0.15 : 0.38) ||
    local.z < 0.02 ||
    p.low ||
    p.motion === "Crawl" ||
    p.motion === "Prone"
  )
    return;
  const paired = !!p.gesture?.target?.lateral;
  const load = MathUtils.smoothstep(d, 0.41, 0.98);
  const low = MathUtils.smoothstep(1.4 - local.y, 0, 0.85);
  const bend = (0.43 * load + 0.5 * low) * w;
  bones.Spine.rotation.x += bend * 0.66;
  bones.Chest.rotation.x += bend * 0.34;
  bones.Neck.rotation.x -= bend * 0.44;
  bones.Chest.rotation.y +=
    w *
    clamp(
      Math.atan2(local.x, local.z) - (paired ? -0.1 : 0.3 * load),
      -0.67,
      0.43,
    );
  const shoulder = scene.worldToLocal(pos(bones.ArmR));
  if (paired) shoulder.lerp(scene.worldToLocal(pos(bones.ArmL)), 0.5);
  const v = local.clone().sub(shoulder);
  const horizontal = Math.hypot(v.x, v.z);
  const drop =
    Math.min(
      p.gesture?.searchSpot != null && !p.gesture.fixture ? 0.46 : 0.33,
      Math.max(0, shoulder.y - local.y - 0.2),
    ) * w;
  const extra = Math.max(
    0,
    horizontal - Math.sqrt(Math.max(0.1, 0.61 ** 2 - (v.y + drop) ** 2)),
  );
  const shift = paired
    ? Math.min(0.71, extra + 0.05 * load, Math.max(0, d - 0.49)) * w
    : Math.min(0.48, extra) * w;
  const delta = v.setY(0).normalize().multiplyScalar(shift);
  const right = pos(bones.FootR),
    left = pos(bones.FootL);
  const height = Math.max(drop, 0.77 * shift * shift);
  bones.Hips.position.add(delta);
  bones.Hips.position.y -= height;
  // A door pivots away from the body. Keep the lead shoe on its approach
  // line instead of following the changing horizontal arm extension.
  const step =
    p.gesture?.door != null
      ? local
          .clone()
          .setY(0)
          .normalize()
          .multiplyScalar(0.16 * load * w)
      : delta.clone().multiplyScalar(0.97);
  step.y = 0.058 * Math.sin(w * Math.PI) * load;
  right.add(step.multiplyScalar(scene.scale.y).applyQuaternion(orientation));
  for (const side of ["R", "L"]) {
    const lead = side === "R";
    solve(
      bones["Thigh" + side],
      bones["Shin" + side],
      bones["Foot" + side],
      lead ? right : left,
      new V(lead ? 0.18 : -0.18, 0, 1).applyQuaternion(orientation),
      1,
      true,
    );
  }
}
export function contacts(scene, bones) {
  let last,
    locks = {};
  return (mode, p, hand) => {
    scene.updateWorldMatrix(true, false);
    const orientation = world(scene);
    // Walk and sprint share the same blended distance phase. Preserve the
    // plant across that transition; other stance families clear their locks.
    const family = mode === "Sprint" ? "Walk" : mode;
    if (last !== family || p?.vault || !Number.isFinite(p?.stride)) locks = {};
    last = family;
    for (const side of ["L", "R"]) {
      const ankle = bones["Foot" + side];
      if (
        !p?.firstPersonBody &&
        ["Walk", "Sprint", "Sneak", "Limp"].includes(mode) &&
        Number.isFinite(p?.stride) &&
        !p.vault
      ) {
        const at = pos(ankle),
          height = (at.y - scene.position.y) / scene.scale.y;
        if (height > 0.165) {
          delete locks[side];
          continue;
        }
        if (!locks[side]) {
          if (height > (mode === "Walk" ? 0.116 : 0.129)) continue;
          locks[side] = at.clone();
        }
        const goal = locks[side].clone();
        goal.y = at.y;
        if (at.distanceTo(goal) > 0.72) {
          delete locks[side];
          continue;
        }
        // Yield continuously at the edge of the reach envelope. Dropping
        // the lock here would snap the ankle forward in a single frame.
        goal.sub(at).clampLength(0, 0.24 * scene.scale.y);
        goal.add(at);
        locks[side].copy(goal);
        const weight = 1 - MathUtils.smoothstep(height, 0.137, 0.165);
        solve(
          bones["Thigh" + side],
          bones["Shin" + side],
          ankle,
          goal,
          new V(0, 0, 1).applyQuaternion(orientation),
          weight,
          true,
        );
      }
    }
    const target = p?.gesture?.target;
    if (!target || !hand.reach) return;
    const local = scene.worldToLocal(new V(target.x, target.y, target.z));
    if (local.z < -0.12 && !p.gesture.collected) return;
    const g = p.gesture;
    const hardware =
      g.station ||
      g.searchSpot != null ||
      g.fixture ||
      g.timer ||
      g.bell ||
      g.door != null ||
      g.record != null ||
      g.cell ||
      g.partner != null;
    if (hardware) {
      const start = g.door != null && g.anchor;
      const brace = start
        ? scene.worldToLocal(new V(start.x, start.y, start.z))
        : local;
      braceForContact(
        scene,
        bones,
        brace,
        hand.reach * (1 - (hand.lift || 0)),
        orientation,
        p,
      );
      // Rise clear of the surface, then finish in the moving actor’s frame.
      if (hand.lift) {
        local.lerp(new V(0.28, 1.24, 0.39), hand.lift);
        local.y += 0.13 * Math.sin(Math.PI * hand.lift);
        local.lerp(new V(0.27, 0.98, 0.16), hand.pocket);
      }
    }
    // Reach with the free hand, drawing the second arm in for a rescue.
    for (const side of ["R", "L"]) {
      const w = side === "R" ? hand.reach : hand.support;
      if (!w) continue;
      const offset = side === "R" ? 1 : -1;
      const goal = local.clone();
      const wrist = bones["Hand" + side];
      const pad = bones[(hand.point ? "Index3" : "Middle2") + side];
      let contact;
      if (hardware) {
        contact = scene.localToWorld(local.clone());
        const span = pos(pad).distanceTo(pos(wrist)) + (hand.point ? 0.015 : 0);
        if (hand.support && target.lateral) {
          contact.x += offset * target.lateral.x;
          contact.z += offset * target.lateral.z;
        } else if (hand.support)
          contact.add(
            new V(offset * 0.12, 0, -0.12).applyQuaternion(orientation),
          );
        const axis = contact
          .clone()
          .sub(pos(bones["Arm" + side]))
          .normalize();
        goal.copy(
          scene.worldToLocal(contact.clone().addScaledVector(axis, -span)),
        );
      } else goal.z = Math.max(0.08, goal.z - 0.075);
      goal.x += 0.13 * hand.sweep;
      goal.z -= 0.105 * hand.retract;
      goal.y += 0.05 * hand.retract;
      if (!hardware && hand.support) goal.x += offset * 0.12;
      solve(
        bones["Arm" + side],
        bones["Forearm" + side],
        bones["Hand" + side],
        scene.localToWorld(goal),
        new V(offset * 0.45, -0.65, -0.65).applyQuaternion(orientation),
        w,
      );
      if (contact) {
        const prior = wrist.quaternion.clone();
        const from = pos(pad).sub(pos(wrist)),
          to = contact.sub(pos(wrist));
        if (to.lengthSq() > 0.00001 && from.lengthSq() > 0.00001)
          turn(wrist, from, to);
        wrist.quaternion.slerp(prior, 1 - w);
      }
    }
  };
}
