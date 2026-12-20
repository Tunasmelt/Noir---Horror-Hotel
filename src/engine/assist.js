import { Vector3 } from "three";

// Two contact points on the near side of the moving shoulder girdle.
// The approach axis stays independent of which way the partner faces.
export function shoulderGrip(bones) {
  const center = new Vector3(),
    other = new Vector3();
  return (actor) => {
    bones.ArmR.getWorldPosition(center);
    center.lerp(bones.ArmL.getWorldPosition(other), 0.5);
    const dx = actor.x - center.x,
      dz = actor.z - center.z;
    const distance = Math.hypot(dx, dz);
    const x = distance > 0.08 ? dx / distance : Math.sin(actor.yaw);
    const z = distance > 0.08 ? dz / distance : Math.cos(actor.yaw);
    center.x += 0.095 * x;
    center.z += 0.095 * z;
    center.y -= 0.035;
    return {
      x: center.x,
      y: center.y,
      z: center.z,
      lateral: { x: -z * 0.167, z: x * 0.167 },
    };
  };
}
