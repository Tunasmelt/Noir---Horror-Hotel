import { doors, panelHit } from "./props.js";
// Interpolate only other players. Interactions always use the latest server state.
export function snapshots(delay = 85) {
  const samples = [], shown = new Map();
  // A newly observed action may start on the latest packet, before its
  // earlier frames reach the interpolation window. Never rewind that action
  // when the window catches up. A new action sequence starts a fresh clock.
  function finish(state, local) {
    const present = new Set();
    let changed = false;
    const players = state.players.map(p => {
      const g = p.gesture;
      if (p.id === local || !g?.seq || !Number.isFinite(g.remaining)) return p;
      present.add(p.id);
      const prior = shown.get(p.id);
      const remaining = prior?.seq === g.seq && prior.role === p.role && prior.kind === g.kind
        ? Math.min(prior.remaining, g.remaining) : g.remaining;
      shown.set(p.id, {seq:g.seq, role:p.role, kind:g.kind, remaining});
      if (remaining === g.remaining) return p;
      changed = true;
      return {...p, gesture:{...g, remaining}};
    });
    for (const id of shown.keys()) if (!present.has(id)) shown.delete(id);
    return changed ? {...state, players} : state;
  }
  function push(s, t) {
    if (!s || s.end || s.time > samples.at(-1)?.s.time) {
      samples.length = 0;
      shown.clear();
    }
    if (s && !s.end) samples.push({ s, t });
    if (samples.length > 12) samples.shift();
  }
  function read(now, latest, local) {
    const target = now - delay;
    while (samples.length > 2 && samples[1].t <= target) samples.shift();
    const [a, b] = samples;
    if (!b || target >= b.t) return finish(latest, local);
    const u = Math.min(1, Math.max(0, (target - a.t) / (b.t - a.t || 1)));
    const players = latest.players.map((p) => {
      if (p.id === local) return p;
      const old = a.s.players.find((q) => q.id === p.id);
      const next = b.s.players.find((q) => q.id === p.id);
      // Doors, cover and the capture reaction must share one packet.
      // The collision origin stays fixed during a hiding transition.
      if (p.cover || old?.cover || next?.cover) return p;
      if (
        !old ||
        !next ||
        p.hidden !== old.hidden || p.hidden !== next.hidden ||
        p.caught !== old.caught || p.caught !== next.caught ||
        p.camera !== old.camera || p.camera !== next.camera ||
        p.out ||
        p.role !== old.role || p.role !== next.role ||
        Math.hypot(p.x - old.x, p.z - old.z) > 3 ||
        Math.hypot(p.x - next.x, p.z - next.z) > 3 ||
        b.t - a.t > 240
      )
        return p;
      // A new beam must not sweep through aim recorded while it was off.
      // Keep walking on the usual interpolation timeline.
      let ignition;
      if (p.light) {
        for (let i = samples.length - 1; i >= 0; i--) {
          const sample = samples[i];
          const q = sample.s.players.find((player) => player.id === p.id);
          if (!q?.light || q.role !== p.role) break;
          if (sample.t <= target) {
            ignition = undefined;
            break;
          }
          ignition = q;
        }
      }
      const f = (k) => old[k] + (next[k] - old[k]) * u;
      // Doors are current while remote movement is buffered. Drop only a
      // stale position that overlaps the live panel, retaining buffered aim.
      let x = f("x"),
        z = f("z");
      if (
        latest.open &&
        doors.some(
          (_, i) =>
            panelHit(latest, i, x, z, 0.34) &&
            !panelHit(latest, i, p.x, p.z, 0.34),
        )
      ) {
        x = p.x;
        z = p.z;
      }
      const angle = (key) => {
        const d = next[key] - old[key];
        return Number.isFinite(d)
          ? old[key] + u * Math.atan2(Math.sin(d), Math.cos(d))
          : p[key];
      };
      return {
        ...p,
        // Before the buffered takeoff, keep the last grounded lamp state.
        light: p.vault && !old.vault ? old.light : p.light,
        vault:
          old.vault && next.vault
            ? {
                ...old.vault,
                t: old.vault.t + u * (next.vault.t - old.vault.t),
              }
            : old.vault,
        motion: old.vault ? old.motion : next.motion,
        landings: old.landings,
        impact: old.impact,
        x,
        z,
        boost:
          Number.isFinite(old.boost) && Number.isFinite(next.boost)
            ? f("boost")
            : p.boost,
        stride:
          Number.isFinite(old.stride) && Number.isFinite(next.stride)
            ? f("stride")
            : p.stride,
        yaw: ignition?.yaw ?? angle("yaw"),
        pitch:
          ignition?.pitch ??
          (Number.isFinite(old.pitch) && Number.isFinite(next.pitch)
            ? f("pitch")
            : p.pitch),
        lean:
          Number.isFinite(old.lean) && Number.isFinite(next.lean)
            ? f("lean")
            : p.lean,
        gesture:
          // Hinged panels and jamb buttons already use the latest packet.
          // Buffering just the fingers rewinds a reach as samples arrive.
          // Keep both hands on the same clock as the other actor's reaction.
          p.gesture?.partner == null &&
          p.gesture?.door == null &&
          p.gesture?.searchSpot == null &&
          // World fixtures, panels, receiver and bell have authoritative
          // contact times; render the reaching hand on that same packet.
          !p.gesture?.station &&
          !p.gesture?.fixture &&
          !p.gesture?.timer &&
          !p.gesture?.bell &&
          // Items leave the shelf on the award packet. Keep their grip in sync.
          p.gesture?.record == null &&
          !p.gesture?.cell &&
          p.gesture?.seq &&
          old.gesture?.seq === p.gesture.seq &&
          next.gesture?.seq === p.gesture.seq &&
          old.gesture.partner === p.gesture.partner &&
          (!p.gesture.committed || old.gesture.committed) &&
          (!p.gesture.searched || old.gesture.searched)
            ? {
                ...p.gesture,
                remaining:
                  old.gesture.remaining +
                  (next.gesture.remaining - old.gesture.remaining) * u,
              }
            : p.gesture,
        direction: angle("direction"),
      };
    });
    return finish({ ...latest, players }, local);
  }
  return { push, read };
}
