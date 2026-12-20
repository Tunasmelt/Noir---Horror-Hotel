import * as T from "three";
import { readFileSync } from "node:fs";
const data = Object.fromEntries(
  ["walk", "run"].map((k) => [
    k,
    JSON.parse(readFileSync("motion/humanoid3d_" + k + ".txt")).Frames,
  ]),
);
// DeepMimic: Y up, +X forward. NOIR: Y up, +Z forward.
// The prototype's L suffix denotes screen left in front view (anatomical right).
export function capture(mode, bones, role) {
  const run = mode === "Sprint",
    frames = data[run ? "run" : "walk"];
  const mapping = {
    Hips: 4,
    Spine: 8,
    Head: 12,
    ThighL: 16,
    ShinL: 20,
    FootL: 21,
    ArmL: 25,
    ForearmL: 29,
    ThighR: 30,
    ShinR: 34,
    FootR: 35,
    ArmR: 39,
    ForearmR: 43,
  };
  const duration = run ? 0.59 : 0.79;
  const tracks = [],
    times = frames.map((_, j) => (duration * j) / (frames.length - 1));
  const poses = bones.map((b) => {
    const n = b.name,
      k = mapping[n];
    const qs = frames.map((f) => {
      const q = new T.Quaternion();
      if (/^(Index|Middle|Ring|Little)/.test(n)) {
        const side = n.endsWith("L") ? -1 : 1;
        return q.setFromAxisAngle(
          new T.Vector3(0, 0, 1),
          -side * (run ? 0.46 : 0.25),
        );
      }
      if (k === undefined) return q;
      if (/Shin|Forearm/.test(n))
        return q.setFromAxisAngle(new T.Vector3(1, 0, 0), -f[k]);
      q.set(-f[k + 3], f[k + 2], f[k + 1], f[k]).normalize();
      if (n.startsWith("Arm")) {
        q.z *= 0.32;
        q.y *= 0.55;
        q.normalize();
        q.premultiply(
          new T.Quaternion().setFromAxisAngle(
            new T.Vector3(0, 0, 1),
            n.endsWith("L") ? -0.09 : 0.09,
          ),
        );
        if (role === 0 && !run) q.slerp(new T.Quaternion(), 0.55);
      }
      return q;
    });
    // Distribute the small heading drift over the cycle so it wraps in place.
    const correction = qs.at(-1).clone().invert().multiply(qs[0]);
    qs.forEach((q, j) =>
      q
        .multiply(new T.Quaternion().slerp(correction, j / (qs.length - 1)))
        .normalize(),
    );
    tracks.push(
      new T.QuaternionKeyframeTrack(
        n + ".quaternion",
        times,
        qs.flatMap((q) => q.toArray()),
      ),
    );
    return qs;
  });
  const offset = [];
  const root = bones[0];
  frames.forEach((f, j) => {
    bones.forEach((b, k) => b.quaternion.copy(poses[k][j]));
    root.position.set(0, 0, 0);
    root.updateMatrixWorld(true);
    let floor = Infinity;
    for (const b of bones.filter((b) => b.name.startsWith("Foot"))) {
      for (const z of [-0.07, 0.16])
        for (const x of [-0.069, 0.069])
          floor = Math.min(
            floor,
            new T.Vector3(x, -0.107, z).applyMatrix4(b.matrixWorld).y,
          );
    }
    const t = j / (frames.length - 1);
    const lateral = f[3] - frames[0][3] * (1 - t) - frames.at(-1)[3] * t;
    const flight = run ? Math.max(0, f[2] - 0.858) * 0.72 : 0;
    offset.push(-lateral, -floor + 0.005 + flight, 0);
  });
  root.position.set(0, 0.91, 0);
  bones.forEach((b) => b.quaternion.identity());
  root.updateMatrixWorld(true);
  tracks.push(new T.VectorKeyframeTrack("Hips.position", times, offset));
  return new T.AnimationClip(mode, duration, tracks);
}
