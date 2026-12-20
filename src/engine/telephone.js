import * as T from "three";
import { prop } from "./props.js";
import { telephone, receiverHome, phonePose } from "../../shared/stations.js";

export function deskPhone(scene, lite) {
  const receiver = prop("telephone", lite, "receiver");
  receiver.name = "Bakelite receiver";
  receiver.geometry.translate(0, -0.247, 0.08);
  receiver.scale.setScalar(telephone.scale);
  const count = lite ? 20 : 72;
  const cord = new T.InstancedMesh(
    new T.CylinderGeometry(0.005, 0.005, 1, 6),
    new T.MeshStandardMaterial({ color: 0x262022, roughness: 0.55 }),
    count,
  );
  cord.name = "Braided telephone cable";
  cord.frustumCulled = false;
  cord.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(receiver, cord);
  const anchor = new T.Vector3(-0.2, 0.051, 0.085)
    .multiplyScalar(telephone.scale)
    .applyAxisAngle(new T.Vector3(0, 1, 0), telephone.yaw);
  anchor.add(new T.Vector3(telephone.x, telephone.y, telephone.z));
  const end = new T.Vector3(),
    previous = new T.Vector3(),
    current = new T.Vector3(),
    delta = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    joint = new T.Object3D();
  let returned = false;
  return (s) => {
    const actor = s?.players.find(
      (p) =>
        p.gesture?.station === "phone" &&
        !p.caught &&
        !p.out &&
        !p.vault &&
        p.hidden == null,
    );
    if (!actor && returned) return;
    returned = !actor;
    const pose = actor ? phonePose(actor) : receiverHome;
    receiver.position.set(pose.x, pose.y, pose.z);
    receiver.rotation.set(0, pose.yaw ?? telephone.yaw, pose.roll || 0, "YXZ");
    end
      .set(-0.213, -0.048, 0)
      .multiplyScalar(telephone.scale)
      .applyQuaternion(receiver.quaternion)
      .add(receiver.position);
    previous.copy(anchor);
    for (let i = 1; i <= count; i++) {
      const t = i / count,
        sag = Math.sin(t * Math.PI),
        angle = t * Math.PI * 22;
      current.lerpVectors(anchor, end, t);
      current.x -= sag * (0.113 + (lite ? 0 : 0.009 * Math.sin(angle)));
      current.y -= sag * (0.14 + 0.12 * (pose.mix || 0));
      if (current.z > -5.975) current.y += 0.022 * sag;
      else current.y = Math.max(current.y, 1.188);
      current.z += sag * (lite ? 0 : 0.009 * Math.cos(angle));
      delta.subVectors(current, previous);
      joint.position.lerpVectors(current, previous, 0.5);
      joint.scale.y = delta.length() + 0.003;
      joint.quaternion.setFromUnitVectors(up, delta.normalize());
      joint.updateMatrix();
      cord.setMatrixAt(i - 1, joint.matrix);
      previous.copy(current);
    }
    cord.instanceMatrix.needsUpdate = true;
  };
}
