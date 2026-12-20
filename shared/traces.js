// Bounded event records keep the paper positions identical on replay and reconnect.
export const piles = [
  [0, 3.55],
  [-0.16, -2.24],
  [9.65, 7.14],
];
export const hooks = [
  [-0.91, -5.91],
  [8.48, 6.42],
];
export function reactions(s, dt) {
  for (const e of Object.values(s.scuffs || {}))
    e.age = Math.min(2, e.age + dt);
  for (const e of Object.values(s.rattles || {}))
    e.age = Math.min(3, e.age + dt);
  for (const p of s.players) {
    if (p.out || p.caught || p.hidden != null || p.vault || p.camera) continue;
    if (p.motion === "Sprint" && p.boost > 0.5) {
      for (const [i, [x, z]] of piles.entries()) {
        const old = s.scuffs?.[i],
          dx = old?.dx || 0,
          dz = old?.dz || 0;
        if (old?.age < 1.1 || Math.hypot(x + dx - p.x, z + dz - p.z) > 0.62)
          continue;
        const bound = (v) => Math.max(-0.72, Math.min(0.72, v));
        const dir = p.direction ?? p.yaw + Math.PI;
        s.scuffs ??= {};
        s.scuffs[i] = {
          age: 0,
          seq: (old?.seq || 0) + 1,
          ox: dx,
          oz: dz,
          dx: bound(dx + Math.sin(dir) * 0.68),
          dz: bound(dz + Math.cos(dir) * 0.68),
        };
      }
    }
    if (p.impact > 0 && p.landings) {
      for (const [i, [x, z]] of hooks.entries()) {
        if (Math.hypot(p.x - x, p.z - z) > 2.85) continue;
        s.rattles ??= {};
        const last = s.rattles[i];
        if (last?.who === p.id && last?.landing === p.landings) continue;
        s.rattles[i] = {
          age: 0,
          seq: (last?.seq || 0) + 1,
          who: p.id,
          landing: p.landings,
        };
      }
    }
  }
}
export function leafPose(s, i, j, reduced) {
  const [x, z] = piles[i],
    e = s.scuffs?.[i];
  const t =
    !e || reduced
      ? 1
      : Math.max(0, Math.min(1, (e.age - 0.024 * j) / (0.49 + 0.062 * j)));
  const arc = 4 * t * (1 - t),
    u = 1 - (1 - t) ** 3,
    side = (j - 1.5) * 0.131;
  return {
    x: x + side + (e ? e.ox + (e.dx - e.ox) * u : 0) + side * arc,
    z: z + 0.108 * Math.sin(j * 7.47) + (e ? e.oz + (e.dz - e.oz) * u : 0),
    y: 0.032 + j * 0.0017 + arc * (0.235 + 0.031 * j),
    yaw: j * 1.24 + (e ? (e.seq - 1 + u) * (0.53 + j * 0.07) : 0),
    roll: arc * Math.sin(8 * t + j) * 0.79,
  };
}
export function pendulum(s, i, reduced) {
  const t = s.rattles?.[i]?.age;
  return reduced || t == null || t >= 3
    ? 0
    : 0.54 * Math.exp(-2.14 * t) * Math.sin(t * 10.4);
}
