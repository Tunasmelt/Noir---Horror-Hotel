import * as T from "three";
import { visible } from "../../shared/world.js";
const { smoothstep, damp, clamp } = T.MathUtils;

export function attention(state, observer) {
  if (observer.caught || observer.hidden != null) return;
  let best = 5,
    focus;
  for (const p of state.players) {
    if (p === observer || p.hidden != null || p.out || p.camera) continue;
    const d = Math.hypot(p.x - observer.x, p.z - observer.z);
    if (d < best && visible(state, observer, p)) {
      best = d;
      focus = new T.Vector3(
        p.x,
        p.motion === "Crawl" || p.motion === "Prone"
          ? 0.4
          : p.low
            ? 1.14
            : p.role === "Silencer"
              ? 1.96
              : 1.66,
        p.z,
      );
      focus.threat = !!p.hunter;
    }
  }
  return focus;
}
export function face(scene, bones, name) {
  const eye = bones.EyeR.getWorldPosition(new T.Vector3());
  const masked = name === "Silencer";
  const parts = [];
  // Lip seam offsets in the bind pose relative to each fitted eye.
  const lipY = {
    Detective: -0.071,
    Journalist: -0.06,
    Medic: -0.065,
    Hacker: -0.071,
    Insider: -0.067,
  }[name];
  if (!masked)
    for (const key of ["Skin", "Lashes", "Brow"]) {
      const mesh = scene.getObjectByName(key),
        g = mesh.geometry,
        p = g.attributes.position;
      const close = new T.BufferAttribute(new Float32Array(p.count * 3), 3),
        worry = close.clone(),
        alert = close.clone(),
        pain = close.clone(),
        tension = close.clone(),
        breath = close.clone();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          dx = Math.abs(x) - eye.x,
          dy = p.getY(i) - eye.y,
          z = p.getZ(i) - eye.z;
        if (z < 0.003) continue;
        if (key === "Skin") {
          const lip = dy - lipY,
            u = Math.abs(x);
          const mouth =
            (1 - smoothstep(Math.abs(lip), 0.006, 0.024)) *
            (1 - smoothstep(u, 0.022, 0.042)) *
            smoothstep(z, 0.008, 0.021);
          const corner = mouth * smoothstep(u, 0.006, 0.022);
          const cheek =
            (1 - smoothstep(Math.abs(dy + 0.032), 0.004, 0.027)) *
            (1 - smoothstep(Math.abs(dx), 0.01, 0.036));
          const sign = Math.sign(x);
          const jaw = mouth * (1 - smoothstep(lip, -0.008, 0.004));
          tension.setXYZ(
            i,
            0.002 * sign * corner,
            -0.0028 * jaw + 0.0015 * corner * sign,
            0.0014 * cheek - 0.0012 * corner,
          );
          breath.setXYZ(
            i,
            -0.0028 * sign * corner,
            -0.003 * mouth * (1 - smoothstep(lip, -0.005, 0.002)),
            0.0016 * mouth,
          );
          pain.setXYZ(
            i,
            sign * 0.0035 * corner,
            corner * (sign > 0 ? 0.0035 : -0.002) + 0.003 * cheek,
            0.0018 * cheek,
          );
          alert.setXYZ(i, 0.001 * sign * corner, -0.0045 * corner, 0);
        }
        if (Math.abs(dx) > 0.032 || dy < -0.022) continue;
        const lid =
          (1 - smoothstep(Math.abs(dx), 0.013, 0.021)) *
          (1 - smoothstep(Math.abs(dy + 0.002), 0.009, 0.018));
        if (key !== "Brow")
          close.setXYZ(i, 0, (-0.0028 - dy) * lid, 0.0016 * lid);
        const arch =
          (1 - smoothstep(Math.abs(dy - 0.022), 0.006, 0.017)) *
          (1 - smoothstep(Math.abs(dx), 0.015, 0.032));
        const eyelid = key === "Brow" ? 0 : lid;
        const upper = smoothstep(dy, -0.003, 0.002);
        alert.setXYZ(i, 0, 0.006 * arch + 0.0023 * eyelid * upper, 0);
        pain.setXYZ(
          i,
          0,
          (-0.0028 - dy) * eyelid * 0.52 - 0.0022 * arch,
          0.0006 * eyelid,
        );
        worry.setXYZ(
          i,
          -Math.sign(x) * 0.0018 * arch,
          arch * clamp(dx * 0.22, -0.004, 0.002),
          0,
        );
      }
      close.name = "Blink";
      worry.name = "Furrow";
      alert.name = "Alarm";
      pain.name = "Wince";
      tension.name = "Tension";
      breath.name = "Exhale";
      g.morphTargetsRelative = true;
      g.morphAttributes.position = [close, worry, alert, pain, breath];
      if (key === "Skin") g.morphAttributes.position.push(tension);
      mesh.updateMorphTargets();
      parts.push(mesh);
    }
  const initialSeed = [...name].reduce((v, k) => v * 31 + k.charCodeAt(0), 1) >>> 0;
  let t = 0, seed = initialSeed;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let next = 0.5 + rand() * 2,
    nextLook = 0,
    yaw = 0,
    pitch = 0,
    stress = 0,
    alarm = 0,
    painLevel = 0,
    breathing = 0,
    look = 0;
  function expression(mode, dt, focus, player) {
    t += dt;
    if (t > next + 0.22) next = t + 2 + rand() * 4;
    const phase = t - next;
    const blink =
      smoothstep(phase, 0, 0.075) * (1 - smoothstep(phase, 0.095, 0.21));
    if (t > nextLook) {
      nextLook = t + 0.55 + rand() * 1.8;
      look = (rand() - 0.5) * 0.14;
    }
    const local = focus && bones.Head.worldToLocal(focus.clone());
    const active = local?.z > 0.13 && mode !== "Captured";
    yaw = damp(
      yaw,
      active ? clamp(Math.atan2(local.x, local.z), -0.51, 0.51) : look,
      12,
      dt,
    );
    pitch = damp(
      pitch,
      active ? clamp(-Math.atan2(local.y - 0.04, local.z), -0.28, 0.32) : 0,
      12,
      dt,
    );
    bones.Neck.rotation.y += yaw * 0.16;
    bones.Head.rotation.y += yaw * (masked ? 0.6 : 0.24);
    bones.Head.rotation.x += pitch * 0.45;
    const cue = player?.expression;
    const startled = cue === "Alarm" || (active && focus.threat);
    const hurt =
      cue === "Wince" ||
      player?.injured > 0 ||
      ["Limp", "Prone", "Crawl"].includes(mode);
    alarm = damp(
      alarm,
      Number(startled || mode === "Captured"),
      startled ? 14 : 4,
      dt,
    );
    painLevel = damp(painLevel, Number(hurt), 9, dt);
    breathing = damp(
      breathing,
      mode === "Sprint" || cue === "Exhale" ? 1 : 0,
      4.5,
      dt,
    );
    if (masked) return;
    bones.Head.rotation.z += 0.054 * painLevel;
    bones.Head.rotation.x += 0.075 * painLevel - 0.038 * alarm;
    stress = damp(
      stress,
      {
        Captured: 1,
        Sprint: 0.65,
        Limp: 0.9,
        Crawl: 0.85,
        Prone: 0.7,
        Sneak: 0.34,
      }[mode] || 0,
      6,
      dt,
    );
    const exhale = breathing * (0.64 + 0.34 * Math.sin(t * 7.4));
    for (const mesh of parts) {
      mesh.morphTargetInfluences[0] = blink;
      mesh.morphTargetInfluences[1] = stress * (1 - 0.46 * alarm);
      mesh.morphTargetInfluences[2] = alarm * (1 - blink);
      mesh.morphTargetInfluences[3] = painLevel * (1 - blink);
      mesh.morphTargetInfluences[4] = exhale;
      if (mesh.name === "Skin")
        mesh.morphTargetInfluences[5] = Math.min(
          1,
          painLevel * 0.84 + alarm * 0.61,
        );
    }
    for (const b of [bones.EyeL, bones.EyeR]) {
      const near = active
        ? Math.atan2(eye.x, Math.max(0.44, local.length()))
        : 0;
      b.rotation.y += yaw * 0.6 + (b === bones.EyeL ? near : -near);
      b.rotation.x += pitch * 0.55;
      b.position.z -= blink * 0.003 + painLevel * 0.0017;
    }
    bones.Jaw.rotation.x += Math.min(
      0.108,
      stress * 0.039 + 0.054 * alarm + 0.076 * exhale + 0.018 * painLevel,
    );
  }
  expression.reset = () => {
    seed = initialSeed;
    t = nextLook = yaw = pitch = stress = alarm = painLevel = breathing = look = 0;
    next = 0.5 + rand() * 2;
    for (const mesh of parts) mesh.morphTargetInfluences.fill(0);
  };
  return expression;
}
