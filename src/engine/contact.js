import * as T from "three";
// Bend in the shoulder/wrist plane with a down-and-out pole. The view camera
// exaggerates reach, so preserve the wrist and extend the sleeve past full reach.
export function elbowPoint(shoulder, wrist, pole, upper = 0.34, lower = 0.32) {
  const axis = wrist.clone().sub(shoulder),
    distance = axis.length();
  if (distance < 1e-6)
    return shoulder.clone().addScaledVector(pole.clone().normalize(), upper);
  axis.divideScalar(distance);
  const span = T.MathUtils.clamp(
    distance,
    Math.abs(upper - lower) + 0.0001,
    upper + lower,
  );
  const along = (upper * upper - lower * lower + span * span) / (2 * span);
  const bend = pole.clone().addScaledVector(axis, -pole.dot(axis));
  if (bend.lengthSq() < 1e-10)
    bend
      .set(Math.abs(axis.x) < 0.9 ? 1 : 0, Math.abs(axis.x) < 0.9 ? 0 : 1, 0)
      .cross(axis);
  return shoulder
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(
      bend.normalize(),
      Math.sqrt(Math.max(0, upper * upper - along * along)),
    );
}
// Solve the four support pads in the actual item's coordinate system.
// The thumb stays registered on the front. Start from the authored pose
// every frame, so turning an item back never accumulates joint drift.
export function fingerContact() {
  const local = new T.Vector3(),
    goal = new T.Vector3(),
    pivot = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3();
  const inv = new T.Quaternion(),
    delta = new T.Quaternion(),
    parent = new T.Quaternion(),
    identity = new T.Quaternion();
  return (digits, frame, weight) => {
    const { turn, center, size, item } = frame,
      file = item === "record";
    const depth = (file ? 0.025 : 0.056) * size,
      halfWidth = (file ? 0.225 : 0.095) * size,
      height = (file ? 0.275 : 0.108) * size;
    inv.copy(turn).invert();
    for (let i = 0; i < digits.length; i++) {
      const [base, mid, tip] = digits[i];
      tip.updateWorldMatrix(true, false);
      const sample = () =>
        local.set(-0.009, -0.011, -0.002).applyMatrix4(tip.matrixWorld);
      goal.copy(sample()).sub(center).applyQuaternion(inv);
      goal.x = Math.max(-halfWidth + 0.015, goal.x);
      goal.y = Math.max(-height + 0.012 + (3 - i) * 0.018, goal.y);
      goal.z = -depth - [0.0094, 0.0096, 0.0084, 0.0072][i];
      goal
        .applyQuaternion(turn)
        .add(center)
        .lerp(local, 1 - weight);
      // Distal joints are hinges. A projected angle in the joint XY plane
      // changes flexion without allowing sideways or backwards bending.
      for (let step = 0; step < 9; step++) {
        if (sample().distanceToSquared(goal) < 0.00000025) break;
        for (const joint of [tip, mid, base]) {
          pivot.setFromMatrixPosition(joint.matrixWorld);
          parent.setFromRotationMatrix(joint.parent.matrixWorld).invert();
          a.copy(sample()).sub(pivot).applyQuaternion(parent);
          b.copy(goal).sub(pivot).applyQuaternion(parent);
          if (joint === base) {
            delta.setFromUnitVectors(a.normalize(), b.normalize());
            const angle = delta.angleTo(identity);
            if (angle > 0.115) delta.slerp(identity, 1 - 0.115 / angle);
            joint.quaternion.premultiply(delta);
          } else {
            const angle = Math.atan2(
              a.x * b.y - a.y * b.x,
              a.x * b.x + a.y * b.y,
            );
            joint.rotation.z = T.MathUtils.clamp(
              joint.rotation.z + T.MathUtils.clamp(angle * 0.48, -0.105, 0.105),
              joint === mid ? -1.5 : -1.05,
              -0.025,
            );
          }
          joint.updateWorldMatrix(false, true);
        }
      }
    }
  };
}

// Bind poses are bilaterally symmetric. Reflect in object space and back
// through the opposite bind axis, keeping the final bone transform rigid.
export function oppositeGrip(frame) {
  const plane = new T.Matrix4()
    .makeRotationFromQuaternion(frame.turn)
    .setPosition(frame.center);
  const inverse = plane.clone().invert();
  const mirror = plane
    .multiply(new T.Matrix4().makeScale(-1, 1, 1))
    .multiply(inverse);
  const lift = T.MathUtils.smoothstep(frame.mix, 0.33, 0.87);
  mirror.elements[13] -= 0.65 * (1 - lift);
  mirror.elements[12] += 0.13 * (1 - lift);
  return mirror;
}
export function supportHand(bone) {
  const left = bone("ForearmR"),
    right = bone("ForearmL");
  const pairs = [];
  for (const digit of ["Thumb", "Index", "Middle", "Ring", "Little"])
    for (let j = 1; j <= 3; j++)
      pairs.push([bone(digit + j + "R"), bone(digit + j + "L")]);
  const local = new T.Matrix4(),
    axis = new T.Matrix4().makeScale(-1, 1, 1);
  const rest=pairs.map(()=>new T.Quaternion()), remembered=pairs.map(()=>new T.Quaternion());
  const reflected=(a,q)=>q.set(a.x,-a.y,-a.z,a.w);
  const apply = (frame) => {
    if (!frame?.mirror) return;
    left.updateWorldMatrix(true, false);
    right.parent.updateWorldMatrix(true, false);
    local
      .copy(right.parent.matrixWorld)
      .invert()
      .multiply(frame.mirror)
      .multiply(left.matrixWorld)
      .multiply(axis);
    local.decompose(right.position, right.quaternion, right.scale);
    for (let i=0;i<pairs.length;i++) {
      const [a,b]=pairs[i];
      if(frame.supportExchange){
        if(!frame.supportFrozen)reflected(a.quaternion,remembered[i]);
        b.quaternion.copy(rest[i]).slerp(remembered[i],frame.supportAmount);
      }else reflected(a.quaternion,b.quaternion);
    }
  };
  apply.captureRest=()=>pairs.forEach(([a],i)=>reflected(a.quaternion,rest[i]));
  return apply;
}
