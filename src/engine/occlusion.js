import * as T from "three";

// A solid rectangular wall hides a box only if all four footprint corners
// project strictly inside the same wall. Ignore partial walls and door leaves.
export function screened(eye, box, walls) {
  const { min, max } = box;
  if (eye.y < 0.01 || eye.y > 3.49 || min.y < 0 || max.y > 3.5) return false;
  for (const [x, z, w, d] of walls) {
    const cross = w > d;
    const origin = cross ? eye.z : eye.x;
    const side = cross ? eye.x : eye.z;
    const span = (cross ? w : d) / 2 - 0.01;
    const mid = cross ? x : z;
    const delta = (cross ? z : x) - origin;
    const near = (cross ? min.z : min.x) - origin;
    const far = (cross ? max.z : max.x) - origin;
    if (Math.abs(delta) <= 0.1 || (delta > 0 ? near <= delta : far >= delta))
      continue;
    const left = (cross ? min.x : min.z) - side;
    const right = (cross ? max.x : max.z) - side;
    const offset = side - mid;
    if (
      Math.abs(offset + (left * delta) / near) < span &&
      Math.abs(offset + (right * delta) / near) < span &&
      Math.abs(offset + (left * delta) / far) < span &&
      Math.abs(offset + (right * delta) / far) < span
    )
      return true;
  }
  return false;
}

// Leave shadow casters in all light passes, even behind the camera.
export function screenHotel(objects, eye, walls, lightVolumes = null) {
  const box = new T.Box3();
  function intersects(frustum) {
    if (!frustum.intersectsObject(this)) return false;
    if (this.castShadow && (!lightVolumes || lightVolumes.has(frustum))) return true;
    const source = this.isInstancedMesh ? this : this.geometry;
    if (!source.boundingBox) source.computeBoundingBox();
    box.copy(source.boundingBox).applyMatrix4(this.matrixWorld);
    return frustum.intersectsBox(box) && !screened(eye, box, walls);
  }
  for (const root of objects)
    root.traverse((m) => {
      if (
        m.isMesh &&
        !m.isSkinnedMesh &&
        (!m.castShadow || lightVolumes) &&
        !m.userData.keepFrame &&
        m.frustumCulled &&
        !m.morphTargetInfluences &&
        m.intersectsFrustum === T.Mesh.prototype.intersectsFrustum
      )
        m.intersectsFrustum = intersects;
    });
}
