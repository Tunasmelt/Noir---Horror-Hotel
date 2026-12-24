import { tailor } from "./tailoring.js";
import * as T from "three";
// Rest-space displacement fields are skinned along with the garment.
// Only loose sections move. Straps and upper seams stay pinned.
export function clothEnvelope(mode, player, reach = 0) {
  const tight = player?.cover || player?.sheltering || player?.vault ||
    player?.caught || player?.gesture?.partner != null ||
    ["Prone", "Crawl", "Captured"].includes(mode);
  const low = player?.low || ["Crouch", "Sneak"].includes(mode);
  return Math.min(tight ? .22 : low ? .45 : 1,
    1 - .65 * T.MathUtils.clamp(reach || 0, 0, 1));
}
export function secondary(scene, role, lite) {
  const targets = [];
  scene.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const key = mesh.name;
    const coat = key === "Overcoat",
      cloth =
        coat || ["Jacket", "Blouse", "Uniform", "Tailoring"].includes(key);
    const hair = key === "Hair" && ["Medic", "Journalist"].includes(role);
    const pack = key === "Pack";
    const metal =
      role === "Journalist" ? key.startsWith("Ribs_") : key.startsWith("Hips_");
    if (!cloth && !hair && !pack && !metal) return;
    const g = mesh.geometry,
      p = g.attributes.position,
      side = new T.BufferAttribute(new Float32Array(p.count * 3), 3),
      trail = side.clone();
    const { smoothstep: s } = T.MathUtils;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      let amount;
      if (cloth) {
        amount = coat
          ? 0.054 * (1 - s(y, 0.53, 1.08))
          : 0.009 *
            (1 - s(Math.abs(y - 0.95), 0.02, 0.18)) *
            (1 - s(Math.abs(x), 0.19, 0.26));
      } else if (pack)
        amount = 0.021 * (1 - s(y, 1, 1.52)) * (1 - s(z, -0.15, -0.02));
      else if (hair)
        amount =
          (role === "Medic" ? 0.046 : 0.015) *
          (1 - s(y, 1.49, 1.72)) *
          (1 - s(z, -0.05, 0.06));
      else
        amount =
          role === "Insider" ? 0.028 : role === "Journalist" ? 0.022 : 0.016;
      side.setXYZ(i, amount, 0, 0);
      trail.setXYZ(
        i,
        0,
        metal || pack ? amount * 0.31 : 0,
        -amount * (cloth ? Math.sign(-z) * -0.35 + 0.65 : 0.7),
      );
    }
    side.name = "Sway";
    trail.name = "Follow";
    g.morphTargetsRelative = true;
    g.morphAttributes.position = [side, trail];
    if (cloth) tailor(mesh, lite);
    mesh.updateMorphTargets();
    targets.push(mesh);
  });
  let last,
    clock = 0,
    side = 0,
    tail = 0,
    v = 0,
    w = 0;
  function follow(mode, dt, player, reduced, inhale, reach) {
    const angle = scene.rotation.y,
      delta = angle - (last ?? angle);
    last = angle;
    const turn =
      Math.atan2(Math.sin(delta), Math.cos(delta)) / Math.max(0.016, dt);
    clock += dt;
    const move =
      { Walk: 0.49, Sprint: 1, Sneak: 0.24, Limp: 0.42, Crawl: 0.15 }[mode] ||
      0;
    const phase = Number.isFinite(player?.stride)
      ? player.stride * Math.PI
      : clock * (mode === "Sprint" ? 12 : 7);
    const sway = T.MathUtils.clamp(move * Math.sin(phase) - turn * 0.15, -1, 1);
    const back = move * (0.7 + 0.29 * Math.sin(phase * 2));
    if (reduced) {
      side = tail = v = w = 0;
    } else
      for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120);
        v += ((sway - side) * 290 - 21 * v) * h;
        side += v * h;
        w += ((back - tail) * 156 - 16 * w) * h;
        tail += w * h;
      }
    const envelope = clothEnvelope(mode, player, reach);
    for (const m of targets) {
      if (m.morphTargetDictionary.Inhale != null) {
        m.morphTargetInfluences[2] = inhale;
        m.morphTargetInfluences[3] = reduced
          ? 0
          : Math.min(1, 0.23 + move * 0.56 + reach * 0.52) * (.55 + .45 * envelope);
      }
      m.morphTargetInfluences[0] = T.MathUtils.clamp(side, -1, 1) * envelope;
      m.morphTargetInfluences[1] = T.MathUtils.clamp(tail, -1, 1) * envelope;
    }
  }
  follow.reset = () => {
    last = undefined; clock = side = tail = v = w = 0;
    for (const m of targets) m.morphTargetInfluences.fill(0);
  };
  return follow;
}
