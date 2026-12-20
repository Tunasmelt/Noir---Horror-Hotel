import { coverPose } from "./cover.js";
import { hiding, dist } from "./world.js";
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (t) => t * t * (3 - 2 * t);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function conceal() {
  let spot,
    amount = 0,
    entry = 0;
  return (p, yaw, pitch, dt, reduced = false) => {
    const transition = p?.cover && coverPose(p);
    const current = hiding[p?.hidden];
    if (transition && !reduced) {
      spot = hiding[p.cover.spot];
      entry = p.cover.yaw;
    }
    if (current && current !== spot) {
      spot = current;
      entry = yaw;
      amount = 0;
    }
    if (!spot) return;
    if (!p || p.camera || dist(p, spot) > 2.7) {
      spot = null;
      amount = 0;
      return;
    }
    amount = reduced
      ? Number(!!current)
      : (transition?.t ?? clamp(amount + dt * (current ? 1.52 : -2.05)));
    if (amount === 0) {
      spot = null;
      return;
    }
    const bed = spot.name === "bed",
      mix = smooth(amount);
    const slide =
      transition && !reduced
        ? transition.slide
        : bed
          ? smooth(clamp((amount - 0.58) / 0.42))
          : smooth(clamp((amount - 0.28) / 0.64));
    // Pick the turn direction once. Crossing the look limit mid-turn
    // must not reverse a half-turn around the wardrobe or bed.
    const face = bed ? (-(spot.exit ?? 1) * Math.PI) / 2 : Math.PI;
    const look = wrap(yaw - entry);
    const delta = wrap(face - entry) + clamp(look, -0.85, 0.85) - look;
    const turn = bed
      ? smooth(clamp(amount / 0.59))
      : smooth(clamp((amount - 0.33) / 0.58));
    return {
      bed,
      mix,
      slide,
      x: spot.x - (bed ? (spot.exit ?? 1) * 0.69 : 0.285),
      z: spot.z + (bed ? 0 : -0.496),
      height: bed ? 0.137 : 1.365,
      lower: bed
        ? transition && !reduced
          ? transition.flat
          : smooth(clamp(amount / 0.56))
        : mix,
      yaw: yaw + delta * turn,
      pitch:
        pitch +
        (clamp(pitch, bed ? -0.08 : -0.33, bed ? 0.14 : 0.29) - pitch) *
          (bed ? turn : mix),
    };
  };
}
