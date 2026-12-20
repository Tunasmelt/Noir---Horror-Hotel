import * as T from "three";

// Build one conservative envelope per weighted joint at load time. After
// skinning, each vertex is a weighted average of points inside their union's
// convex hull. The box also covers simultaneous facial and cloth morphs.
export function actorBounds(root, lights) {
  const entries = [];
  const v = new T.Vector3(),
    delta = new T.Vector3();
  root.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const g = mesh.geometry;
    const { position, skinIndex, skinWeight } = g.attributes;
    const morphs = g.morphAttributes.position || [];
    if (morphs.length && !g.morphTargetsRelative) return;
    const joints = new Map();
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(mesh.bindMatrix);
      let pad = 0;
      for (const m of morphs) pad += delta.fromBufferAttribute(m, i).length();
      for (let j = 0; j < 4; j++) {
        if (!skinWeight.getComponent(i, j)) continue;
        const id = skinIndex.getComponent(i, j);
        let joint = joints.get(id);
        if (!joint) {
          joint = { bone: mesh.skeleton.bones[id], box: new T.Box3(), pad: 0 };
          joints.set(id, joint);
        }
        joint.box.expandByPoint(v);
        joint.pad = Math.max(joint.pad, pad);
      }
    }
    for (const [id, joint] of joints) {
      joint.rest = joint.box
        .expandByScalar(joint.pad * mesh.bindMatrix.getMaxScaleOnAxis() + 0.005)
        .applyMatrix4(mesh.skeleton.boneInverses[id]);
    }
    mesh.boundingSphere = new T.Sphere();
    mesh.frustumCulled = true;
    const parts = [...joints.values()];
    for (const joint of parts) joint.pose = new T.Box3();
    entries.push({ mesh, parts });
    mesh.intersectsFrustum = poseTest(mesh, parts, root, lights);
  });
  const box = new T.Box3(),
    local = new T.Matrix4();
  // Called after the final flashlight IK and world transform update. Three
  // tests this same pose independently against the view and each light.
  return function refresh() {
    for (const { mesh, parts } of entries) {
      box.makeEmpty();
      for (const { bone, rest, pose } of parts) {
        local.multiplyMatrices(mesh.bindMatrixInverse, bone.matrixWorld);
        box.union(pose.copy(rest).applyMatrix4(local));
      }
      box.getBoundingSphere(mesh.boundingSphere);
    }
  };
}

// Reject only when one plane excludes every weighted joint on the same side.
// Testing each joint against the entire cone separately would drop triangles
// spanning two bones, e.g. a sleeve crossing a narrow flashlight beam.
export function poseTest(mesh, parts, root, lights) {
  const local = new T.Vector4(),
    transpose = new T.Matrix4();
  return function intersects(frustum) {
    if (!frustum.intersectsObject(mesh)) return false;
    // The light sits near its owner’s fingers. Keep the original sphere
    // test for that pair to avoid self-shadow speckles during the swing.
    if (lights && !lights.has(frustum)) return true;
    if (root?.lampFrustum === frustum) return true;
    transpose.copy(mesh.matrixWorld).transpose();
    for (const plane of frustum.planes) {
      const n = plane.normal;
      local.set(n.x, n.y, n.z, plane.constant).applyMatrix4(transpose);
      const { x, y, z, w } = local;
      let outside = true;
      for (let i = 0; i < parts.length; i++) {
        const { min, max } = parts[i].pose;
        if (
          x * (x > 0 ? max.x : min.x) +
            y * (y > 0 ? max.y : min.y) +
            z * (z > 0 ? max.z : min.z) +
            w >=
          -0.0001
        ) {
          outside = false;
          break;
        }
      }
      if (outside) return false;
    }
    return true;
  };
}
