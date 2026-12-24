import { lampEffort } from "./exertion.js";
import { fitDigit, fitThumb, lampWrist } from "./viewRig.js";
import { mountLamp, lampRadius } from "./pressure.js";
import { blocked, visible } from "../../shared/world.js";
import { gesture } from "../../shared/gestures.js";
import { clearance } from "./handling.js";
import * as T from "three";
import { solve } from "./ik.js";
import { canHoldLamp, lit } from "../../shared/battery.js";
// One prop per remote actor. The renderer assigns a light pool separately.
export function fieldLamp(root) {
  const bone = (k) => root.getObjectByName(k),
    upper = bone("ArmL"),
    fore = bone("ForearmL"),
    wrist = bone("HandL");
  const torch = new T.Group();
  torch.name = "Field lamp";
  root.add(torch);
  const metal = new T.MeshStandardMaterial({
    color: 0xb98947,
    roughness: 0.33,
    metalness: 0.54,
  });
  const black = new T.MeshStandardMaterial({
    color: 0x232128,
    roughness: 0.52,
  });
  const glass = new T.MeshStandardMaterial({
    color: 0x564232,
    emissive: 0xffdfa6,
    emissiveIntensity: 0,
  });
  function piece(r, z, d, mat) {
    const m = new T.Mesh(new T.CylinderGeometry(r, r, d, 16), mat);
    m.rotation.x = Math.PI / 2;
    m.position.z = z;
    torch.add(m);
    return m;
  }
  piece(lampRadius, 0, 0.226, black);
  piece(0.042, 0.115, 0.072, black);
  for (const z of [-0.117, -0.09, 0.076, 0.141])
    piece(z > 0.07 ? 0.046 : 0.028, z, 0.012, metal);
  piece(0.038, 0.153, 0.008, glass).name = "Lamp lens";
  const axis = new T.Vector3(),
    pole = new T.Vector3(),
    goal = new T.Vector3(),
    q = new T.Quaternion(),
    local = new T.Quaternion(),
    angles = new T.Euler(0, 0, 0, "YXZ"),
    desired = new T.Quaternion();
  const shoulder = new T.Vector3(),
    projected = new T.Vector3();
  let raised = false;
  const fingers = ["Index", "Middle", "Ring", "Little"].map((digit) =>
    [1, 2, 3].map((i) => bone(digit + i + "L")),
  );
  const thumb = [1, 2, 3].map((i) => bone("Thumb" + i + "L"));
  // Re-use the FPS wrist transform, reversing its local -Z lamp axis.
  const mount = new T.Group();
  mountLamp(mount);
  const toLamp = new T.Quaternion()
    .setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI)
    .multiply(mount.quaternion.clone().invert());
  const transform = lampWrist();
  const wristTurn = toLamp
    .clone()
    .multiply(new T.Quaternion().setFromRotationMatrix(transform));
  const offset = mount.position
    .clone()
    .sub(new T.Vector3().setFromMatrixPosition(transform))
    .applyQuaternion(toLamp);
  const parent = new T.Quaternion();
  let tuck = 0;
  function update(p, dt = 0, reduced = false, state, effort) {
    torch.visible = canHoldLamp(p);
    if (!torch.visible) {
      glass.emissiveIntensity = 0;
      raised = false;
      return;
    }
    const on = lit(p);
    const active = !reduced && !!effort;
    const rawAim = lampEffort(active ? effort : undefined);
    const basePitch = on ? p.pitch ?? 0 : -0.98;
    const near = Math.max(
      state ? Math.max(
        clearance(state, p, p.yaw, basePitch, effort?.leanOffset),
        active && on && (rawAim.x || rawAim.y)
          ? clearance(state, p, p.yaw - rawAim.x, basePitch + rawAim.y, effort?.leanOffset)
          : 0,
      ) : 0,
      p.gesture?.door != null || p.gesture?.searchSpot != null
        ? 0.53 * gesture(p).reach
        : 0,
    );
    tuck =
      !raised || reduced || !dt ? near : T.MathUtils.damp(tuck, near, 22, dt);
    torch.userData.tuck = tuck;
    const offsetAim = lampEffort(active ? effort : undefined, tuck);
    const pitch = basePitch + (on ? offsetAim.y : 0);
    const yaw = p.yaw - (on ? offsetAim.x : 0);
    const pump = active ? (effort.pump || 0) * (1 - tuck) : 0;
    const fatigue = active ? (effort.fatigue || 0) * (1 - tuck) : 0;
    desired.setFromEuler(
      angles.set(-pitch + 0.068 * tuck, yaw + Math.PI, 0, "YXZ"),
    );
    if (!raised || reduced || !dt || q.angleTo(desired) > 1.7) q.copy(desired);
    else q.slerp(desired, 1 - Math.exp(-16 * dt));
    raised = true;
    axis.set(0, 0, 1).applyQuaternion(q);
    root.updateWorldMatrix(true, false);
    upper.getWorldPosition(shoulder);
    // A leaning character can be half a metre ahead of the movement capsule.
    // Check the projected glass from the animated shoulder, including the mount.
    const advance = 0.37 - 0.29 * tuck - 0.027 * pump;
    let retreat = 0;
    if (state) {
      projected
        .copy(shoulder)
        .addScaledVector(axis, (advance + 0.17) * root.scale.x);
      projected.addScaledVector(
        pole.copy(offset).applyQuaternion(q),
        root.scale.x,
      );
      while (
        retreat < 0.39 &&
        (blocked(state, projected.x, projected.z, 0.036) ||
          !visible(state, p, projected))
      ) {
        retreat += 0.03;
        projected.addScaledVector(axis, -0.03 * root.scale.x);
      }
    }
    goal
      .copy(shoulder)
      .addScaledVector(axis, (advance - retreat) * root.scale.x);
    goal.y -= (0.115 + 0.135 * tuck + 0.019 * fatigue + 0.014 * pump) * root.scale.x;
    pole.set(-0.5, -1, -0.65).applyQuaternion(root.quaternion);
    solve(upper, fore, wrist, goal, pole, 1);
    wrist.parent.getWorldQuaternion(parent);
    wrist.quaternion.copy(parent.invert()).multiply(q).multiply(wristTurn);
    fingers.forEach((digit, i) => fitDigit(digit, i, p.role));
    fitThumb(thumb, p.role);
    local.copy(root.quaternion).invert().multiply(q);
    torch.quaternion.copy(local);
    wrist.getWorldPosition(goal);
    root.worldToLocal(goal);
    torch.position
      .copy(goal)
      .addScaledVector(pole.copy(offset).applyQuaternion(local), 1);
    glass.emissiveIntensity = on
      ? 3.5 * (0.53 + 0.47 * Math.min(1, (p.battery ?? 100) / 15))
      : 0;
    return on ? torch : undefined;
  }
  update.reset = () => {
    raised = false;
    tuck = 0;
    torch.visible = false;
    glass.emissiveIntensity = 0;
  };
  return update;
}
