import { floorAt, footing } from "./floor.js";
// Metres per footfall. The server advances stride only for actual travel.
export const strideLength = {
  Walk: 0.76,
  Sprint: 1.27,
  Sneak: 0.63,
  Limp: 0.66,
  Crawl: 0.44,
};
export function gait() {
  let phase = 0,
    weight = 0,
    height = 1.62,
    run = 0,
    tilt = 0,
    fast = 0,
    slow = 0,
    crouch = 0,
    previous;
  return (p, dt, reduced = false) => {
    let moving =
      { Walk: 1, Sprint: 1.48, Sneak: 0.46, Limp: 0.8, Crawl: 0.33 }[
        p.motion
      ] || 0;
    if (
      (p.motion === "Walk" || p.motion === "Sprint") &&
      Number.isFinite(p.boost)
    )
      moving = 1 + 0.48 * p.boost;
    const active = !p.camera && p.hidden == null && !p.caught && !p.out;
    const cut = previous && (previous.id !== p.id || previous.role !== p.role ||
      previous.appearance !== p.appearance ||
      Math.hypot(p.x - previous.x, p.z - previous.z) > 1.8);
    previous = { id: p.id, role: p.role, appearance: p.appearance, x: p.x, z: p.z };
    const quiet = reduced || !active || p.cover || p.vault || p.gesture?.partner != null;
    if (cut || quiet) weight = run = tilt = fast = slow = 0;
    // Two response times give a short impulse without accumulating offsets.
    const target = moving / 1.48;
    if (quiet || cut) fast = slow = 0;
    else {
      fast += (target - fast) * (1 - Math.exp(-dt * 30));
      slow += (target - slow) * (1 - Math.exp(-dt * 9));
    }
    const brake = Math.max(0, slow - fast);
    const smooth = 1 - Math.exp(-dt * 13);
    const blend = (value, target, speed = smooth) =>
      reduced ? target : value + (target - value) * speed;
    weight = blend(
      weight,
      !quiet && !cut ? moving * footing[floorAt(p)].bob : 0,
    );
    run = blend(
      run,
      !quiet && !cut ? (p.boost ?? Number(p.motion === "Sprint")) : 0,
      1 - Math.exp(-dt * 7),
    );
    if (Number.isFinite(p.stride)) phase = p.stride * Math.PI;
    else if (active && moving)
      phase += dt * (p.motion === "Sprint" ? 10.65 : p.low ? 6.28 : 7.95);
    const aim = p.injured && p.low ? 0.49 : p.low ? 1 : 1.62;
    height = active && !cut ? blend(height, aim) : aim;
    crouch = active ? (cut ? Number(!!p.low && !p.injured) : blend(crouch, Number(!!p.low && !p.injured))) : 0;
    const lateral = Number.isFinite(p.direction)
      ? Math.sin(p.direction - (p.yaw || 0))
      : 0;
    tilt = blend(tilt, !quiet && !cut ? lateral * moving * 0.012 : 0);
    const sway = weight ? Math.sin(phase) * weight : 0,
      bob = weight ? -Math.cos(phase * 2) * weight : 0;
    return {
      crouch,
      brake,
      sway,
      bob,
      run,
      phase,
      height: height + 0.016 * bob,
      roll:
        tilt +
        0.007 * sway +
        (p.injured && !reduced ? 0.026 * Math.max(0, sway) : 0),
    };
  };
}
