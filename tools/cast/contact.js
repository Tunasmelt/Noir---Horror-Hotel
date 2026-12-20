import * as T from "three";
// Re-evaluate sole contact after retargeting. Preserve the reference flight
// phases of the sprint but use each actual deformed shoe to place the hips.
export function ground(clip, root, shoe) {
  const track = clip.tracks.find((t) => t.name === "Hips.position");
  const height = track.values.slice(),
    v = new T.Vector3();
  const mixer = new T.AnimationMixer(root);
  mixer.clipAction(clip).play();
  const feet = ["FootL", "FootR"].map((n) => root.getObjectByName(n));
  for (let i = 0; i < track.times.length - 1; i++) {
    mixer.setTime(track.times[i]);
    root.updateMatrixWorld(true);
    let low = Infinity,
      reference = Infinity;
    for (let j = 0; j < shoe.geometry.attributes.position.count; j++) {
      shoe.getVertexPosition(j, v);
      low = Math.min(low, v.y);
    }
    for (const foot of feet)
      for (const x of [-0.069, 0.069])
        for (const z of [-0.07, 0.16]) {
          reference = Math.min(
            reference,
            v.set(x, -0.107, z).applyMatrix4(foot.matrixWorld).y,
          );
        }
    const airborne =
      clip.name === "Sprint" ? Math.max(0, reference - 0.005) : 0;
    height[3 * i + 1] += airborne - low + 0.002;
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(root);
  height[height.length - 2] = height[1];
  track.values.set(height);
  root.updateMatrixWorld(true);
}
