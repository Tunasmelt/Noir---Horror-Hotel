import { phonePose, panelTarget } from "./stations.js";
export function bellTravel(s) {
  return Math.max(0, 1 - (4 - (s?.bell?.remaining || 0)) / 0.128) ** 2;
}

// Door order matches the guest and service walls in world.js.
export const doors = [-4, 4].flatMap((x) => [-5, 5].map((z) => [x, z, 0.3, 2]));
export function ease(a, b, t) {
  const f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
}
export function doorFraction(s, i, ahead = 0) {
  const swing = s.swings?.[i],
    end = Number(!!s.open[i]);
  if (!swing) return end;
  const u =
    1 - (swing.remaining - (swing.blocked ? 0 : ahead)) / swing.duration;
  const amount = end ? ease(0.36, 0.99, u) : ease(0.39, 0.97, u);
  return swing.from + (end - swing.from) * amount;
}
// Security folds south, clear of the staff shutter and its two switches.
export const latchEnd = (i) => (Number(i) === 2 ? -1 : 1);
export function doorPose(i, fraction, openingSide) {
  const [x, z] = doors[i],
    side = openingSide || Math.sign(x),
    angle = side * Math.PI * fraction;
  const hinge = 0.155 * side;
  const c = Math.cos(angle),
    d = Math.sin(angle);
  return {
    x: x + hinge * (1 - c) + d,
    z: z + latchEnd(i) * (hinge * d + c - 1),
    angle: angle * latchEnd(i),
  };
}
// Both the mesh and the wrist track a point 133 mm along the lever.
export function leverAngle(g) {
  if (g?.door == null || g.returnCatch) return 0;
  const t = 1 - g.remaining / g.duration;
  return -0.56 * ease(0.315, 0.425, t) * (1 - ease(0.46, 0.62, t)) || 0;
}
export function handlePoint(i, fraction, side, openingSide, lever = 0) {
  const { x, z, angle } = doorPose(i, fraction, openingSide);
  const c = Math.cos(angle),
    d = Math.sin(angle),
    offset = latchEnd(i) * (0.72 - 0.133 * Math.cos(lever));
  return {
    x: x + side * 0.226 * c + offset * d,
    y: 1.04 + 0.133 * Math.sin(lever),
    z: z - side * 0.226 * d + offset * c,
  };
}
// The open panel folds flat. A spring release on either jamb closes it.
export function returnPoint(i, side, g) {
  const [x, z] = doors[i];
  const u = g ? 1 - g.remaining / g.duration : 0;
  const depth = 0.316 - 0.018 * ease(0.28, 0.38, u) * (1 - ease(0.46, 0.61, u));
  return { x: x + side * depth, y: 1.19, z: z + latchEnd(i) };
}
export function animateDoor(s, p, i, duration) {
  const from = doorFraction(s, i);
  // Choose the side away from the opener. Reversals keep the existing hinge.
  if (!s.open[i] && !from) {
    s.hinges ??= {};
    s.hinges[i] = p.x < doors[i][0] ? 1 : -1;
  }
  s.open[i] = !s.open[i];
  s.swings ??= {};
  // A reversal starts from the current pose. Only one hand drives the hardware.
  for (const q of s.players)
    if (q !== p && q.gesture?.door === i) delete q.gesture;
  s.swings[i] = {
    from,
    remaining: duration,
    duration,
    owner: p.id,
    seq: p.gesture.seq,
  };
  p.gesture.door = i;
  p.gesture.duration = duration;
  if (!s.open[i]) {
    p.gesture.returnCatch = true;
    p.gesture.side = p.x < doors[i][0] ? -1 : 1;
    p.gesture.target = returnPoint(i, p.gesture.side);
    return;
  }
  p.gesture.side = (p.x < doors[i][0] ? -1 : 1) * (from > 0.5 ? -1 : 1);
  p.gesture.target = handlePoint(i, from, p.gesture.side, s.hinges?.[i]);
}
// Circle versus the same oriented panel that the client draws. A radius
// of zero tests a sight line. Leave a small allowance for the raised trim.
export function panelHit(s, i, x, z, radius, ahead = 0) {
  const [cx, cz] = doors[i];
  if (Math.abs(cx - x) > 2.4 + radius || Math.abs(cz - z) > 3.1 + radius)
    return false;
  const pose = doorPose(i, doorFraction(s, i, ahead), s.hinges?.[i]);
  const c = Math.cos(pose.angle),
    d = Math.sin(pose.angle);
  const dx = x - pose.x,
    dz = z - pose.z;
  const a = Math.max(0, Math.abs(dx * c - dz * d) - 0.15);
  const b = Math.max(0, Math.abs(dx * d + dz * c) - 1);
  return a * a + b * b <= radius * radius;
}
export function tickDoors(s, dt) {
  for (const [i, swing] of Object.entries(s.swings || {})) {
    // Advance in small steps so a delayed tick cannot sweep through a player.
    if (swing.owner != null && !swing.committed) {
      const p = s.players.find((q) => q.id === swing.owner);
      const [x, z] = doors[i];
      const valid =
        p &&
        !p.caught &&
        !p.out &&
        p.hidden == null &&
        !p.vault &&
        !p.cover &&
        !p.camera &&
        p.gesture?.door === Number(i) &&
        p.gesture.seq === swing.seq &&
        Math.hypot(p.x - x, p.z - z) < 1.7;
      if (!valid) {
        if (p?.gesture?.door === Number(i)) delete p.gesture;
        s.open[i] = !s.open[i];
        if (swing.from === Number(s.open[i])) delete s.swings[i];
        else {
          // Resume the interrupted direction without jumping back to an endpoint.
          swing.committed = true;
          swing.remaining = swing.duration;
        }
        continue;
      }
      if (swing.remaining - dt <= swing.duration * 0.69) swing.committed = true;
    }
    swing.blocked = false;
    for (
      let elapsed = 0;
      elapsed < dt && swing.remaining > 0;
      elapsed += 0.004
    ) {
      const last = swing.remaining;
      swing.remaining = Math.max(0, last - Math.min(0.004, dt - elapsed));
      if (
        s.players.some(
          (q) => !q.out && q.hidden == null && panelHit(s, i, q.x, q.z, 0.34),
        )
      ) {
        swing.remaining = last;
        swing.blocked = true;
        break;
      }
    }
    if (swing.remaining <= 1e-8) delete s.swings[i];
  }
}
export function aimPoint(s, player) {
  const g = player?.gesture;
  if (!g) return;
  if (g.station === "phone") return phonePose(player);
  if (g.station) return panelTarget(s, g);
  if (g.fixture) {
    const amount = fixtureFraction(s, g.fixture),
      point = { ...g.target };
    if (g.fixture.startsWith("ward")) point.x -= 0.49 * amount;
    else point.z += amount * (g.fixture === "pantry" ? 0.86 : 0.3);
    return point;
  }
  if (g.bell) return { ...g.target, y: g.target.y - 0.018 * bellTravel(s) };
  if (g.returnCatch) return returnPoint(g.door, g.side, g);
  if (g.door != null)
    return handlePoint(
      g.door,
      doorFraction(s, g.door),
      g.side,
      s.hinges?.[g.door],
      leverAngle(g),
    );
  if (g.partner != null) {
    const partner = s.players.find(
      (q) => q.id === g.partner && !q.out && q.hidden == null,
    );
    if (partner) {
      const r = partner.reaction,
        t = r ? ease(0, 0.5, r.age) : 0;
      const bent = r ? (r.capture ? t : 1 - t) : Number(!!partner.caught);
      const reach = 0.235 * bent;
      return {
        x: partner.x - Math.sin(partner.yaw) * reach,
        y: partner.low ? 0.87 : 1.33 - 0.51 * bent,
        z: partner.z - Math.cos(partner.yaw) * reach,
      };
    }
  }
  return g.target;
}

export function fixtureFraction(s, id) {
  const entry = s?.fixtures?.[id];
  if (!entry) return 0;
  const ward = id.startsWith("ward"),
    end = ward ? 0.8 : id === "pantry" ? 6 : 2.7;
  const u = entry.age,
    travel = ward ? 0.27 : 0.34;
  return (
    (entry.start + (1 - entry.start) * ease(0, travel, u)) *
    (1 - ease(end - travel, end, u))
  );
}
