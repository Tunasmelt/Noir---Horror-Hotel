import * as T from "three";
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const limit = T.MathUtils.clamp;
// Recorded step timing with a shorter stride for a planted change of heading.
// In play the world transform owns yaw. The two artist clips bake a quarter turn.
export function turnClip(walk, sign = 0) {
  const c = walk.clone();
  c.name = sign ? (sign > 0 ? "PivotLeft" : "PivotRight") : "Pivot";
  const q = new T.Quaternion(),
    zero = new T.Quaternion(),
    axis = new T.Vector3(0, 1, 0);
  for (const t of c.tracks) {
    const leg = /Shin|Foot|Thigh/.test(t.name);
    for (let i = 0; i < t.times.length; i++) {
      const u = t.times[i] / walk.duration,
        w = Math.sin(Math.PI * u),
        a = w * (leg ? 0.52 : 0.33);
      if (t.name.endsWith("position")) {
        t.values[3 * i] *= 0.55 * w;
        t.values[3 * i + 1] = 0.91 + (t.values[3 * i + 1] - 0.91) * 0.4 * w;
        t.values[3 * i + 2] *= a;
      } else {
        q.fromArray(t.values, 4 * i).slerp(zero, 1 - a);
        if (t.name === "Hips.quaternion")
          q.premultiply(
            new T.Quaternion().setFromAxisAngle(
              axis,
              sign * 1.570796 * T.MathUtils.smoothstep(u, 0, 1),
            ),
          );
        q.normalize().toArray(t.values, 4 * i);
      }
      t.times[i] = u * 0.56;
    }
  }
  c.duration = 0.56;
  return c;
}
export function steering() {
  let planted,
    angle,
    x,
    z,
    step = 0,
    phase = 0;
  const steer = (p, dt, reduced) => {
    const gaze = p.yaw + Math.PI,
      moving =
        ["Walk", "Sprint", "Sneak", "Limp", "Crawl"].includes(p.motion) &&
        Number.isFinite(p.direction);
    const diff = moving ? wrap(p.direction - gaze) : 0,
      back = Math.abs(diff) > 2.18;
    const travel = wrap(diff + (back ? Math.PI : 0));
    const goal = p.vault
      ? p.vault.to < p.vault.from
        ? Math.PI
        : 0
      : gaze + limit(travel, -1.17, 1.17);
    const snap =
      angle === undefined ||
      Math.hypot(p.x - x, p.z - z) > 2.8 ||
      !!p.vault ||
      !!p.caught;
    x = p.x;
    z = p.z;
    if (snap) {
      angle = goal;
      step = phase = 0;
    }
    const d = wrap(goal - angle);
    if (snap || moving || p.low || p.gesture || reduced) planted = angle;
    const pivot =
      !moving &&
      !p.low &&
      !p.gesture &&
      !p.caught &&
      !p.vault &&
      !reduced &&
      (Math.abs(d) > 0.34 || Math.abs(wrap(goal - planted)) > 0.46);
    if (pivot && phase === 0) phase = 0.00001;
    if (moving || reduced || p.gesture || p.low) {
      step = phase = 0;
    }
    if (phase) {
      phase += dt / 0.56;
      if (phase >= 1) {
        planted = angle;
        phase = Math.abs(d) > 0.34 ? phase % 1 : 0;
      }
    }
    step = phase ? Math.min(1, phase * 6, (1 - phase) * 6) : 0;
    const speed = moving ? 10 : 5.6;
    angle += limit(d * (1 - Math.exp(-13 * dt)), -speed * dt, speed * dt);
    return {
      angle,
      step,
      phase,
      back,
      twist: limit(wrap(gaze - angle), -0.73, 0.73),
      bank: reduced ? 0 : limit(d, -1, 1) * (p.boost || 0) * 0.14,
    };
  };
  steer.reset = () => {
    planted = angle = x = z = undefined;
    step = phase = 0;
  };
  return steer;
}
