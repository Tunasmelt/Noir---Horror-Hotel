import { sameLevel } from "../../shared/levels.js";
import { lit } from "../../shared/battery.js";
import * as T from "three";
import { visible, blocked } from "../../shared/world.js";

// Allocate once for the occupied seats, avoiding shader changes on each toggle.
// Lite keeps the beam closest to the viewer or their line of sight, with a margin for players walking together.
export function observerLight(scene, capacity = 1, lite = false) {
  const slots = Array.from({ length: Math.min(capacity, 5) }, (_, i) => {
    const spot = new T.SpotLight(0xffebce, 0, 12, 0.436, 0.63);
    spot.name = i ? "Field spill " + (i + 1) : "Field spill";
    spot.castShadow = true;
    spot.shadow.mapSize.setScalar(lite ? 160 : capacity > 2 ? 256 : 384);
    spot.shadow.camera.near = 0.035;
    spot.shadow.bias = -0.00045;
    spot.shadow.normalBias = 0.018;
    spot.shadow.autoUpdate = false;
    scene.add(spot, spot.target);
    return spot;
  });
  const pool = [],
    view = new T.Vector3(),
    focus = new T.Vector3(),
    ray = new T.Vector3();
  return (s, p, cast, eye = p, camera) => {
    for (const actor of cast.values())
      if (actor.scene) actor.scene.lampFrustum = null;
    const prioritize = lite && camera;
    if (prioritize) camera.getWorldDirection(view);
    let count = 0;
    for (const q of s.players) {
      if (q.id === p.id || !sameLevel(eye, q) || !lit(q)) continue;
      const actor = cast.get(q.role),
        lamp = actor?.litLamp;
      const d = Math.hypot(eye.x - q.x, eye.z - q.z);
      if (!lamp?.visible || d >= 12 || !visible(s, eye, q)) continue;
      const entry = (pool[count] ??= {
        source: new T.Vector3(),
        axis: new T.Vector3(),
      });
      const { source, axis } = entry;
      lamp.getWorldDirection(axis);
      lamp.getWorldPosition(source);
      source.addScaledVector(axis, 0.17 * lamp.parent.scale.x);
      // The torso can clear a jamb one frame before the glass does.
      if (
        blocked(s, source.x, source.z, 0.012) ||
        !visible(s, q, source) ||
        !visible(s, camera?.position ?? eye, source)
      )
        continue;
      const power =
        (1 - T.MathUtils.smoothstep(d, 8, 12)) *
        (0.53 + 0.47 * Math.min(1, (q.battery ?? 100) / 15)) *
        (1 - 0.89 * (lamp.userData.tuck || 0)) *
        (q.gesture?.station
          ? 0.36
          : q.gesture?.door != null || q.gesture?.bell
            ? 0.45
            : 1);
      entry.score = d;
      if (prioritize) {
        // Nearest approach of the two rays, clamped to the playable foreground.
        // Parallel beams retain the long sightline. No actor positions are used.
        ray.subVectors(camera.position, source);
        const dot = axis.dot(view);
        const depth =
          Math.abs(dot) > 0.995
            ? 6
            : T.MathUtils.clamp(
                (dot * ray.dot(axis) - ray.dot(view)) / (1 - dot * dot),
                1.25,
                6,
              );
        focus.copy(camera.position).addScaledVector(view, depth);
        ray.subVectors(focus, source);
        const reach = 1 - T.MathUtils.smoothstep(ray.length(), 8, 12);
        const alignment = T.MathUtils.smoothstep(
          ray.normalize().dot(axis),
          0.906,
          0.987,
        );
        if (
          alignment * reach > 0 &&
          !blocked(s, focus.x, focus.z, 0) &&
          visible(s, camera.position, focus) &&
          visible(s, source, focus)
        )
          entry.score -= 3.6 * alignment * power * reach;
      }
      entry.power = power;
      entry.id = q.id;
      entry.root = actor.scene;
      entry.used = false;
      count++;
    }
    for (const spot of slots) {
      let best = Infinity,
        winner;
      for (let i = 0; i < count; i++) {
        const candidate = pool[i];
        if (candidate.used) continue;
        const score =
          candidate.score - (spot.userData.owner === candidate.id ? 0.65 : 0);
        if (score < best) {
          best = score;
          winner = candidate;
        }
      }
      spot.userData.owner = winner?.id;
      spot.shadow.autoUpdate = !!winner;
      spot.intensity = winner ? 35 * winner.power : 0;
      if (!winner) continue;
      winner.used = true;
      spot.position.copy(winner.source);
      spot.target.position.copy(winner.source).addScaledVector(winner.axis, 5);
      if (winner.root) winner.root.lampFrustum = spot.shadow.getFrustum();
    }
    return slots[0]?.userData.owner;
  };
}
