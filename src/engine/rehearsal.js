import { strideLength } from "../../shared/gait.js";
// Visual stand-in only. Never insert this actor into simulation or audio.
export function rehearsal(t, reduced) {
  const u = t % 10,
    back = u >= 5;
  const phase = u % 5,
    run = Math.min(1, phase / 3);
  const z = reduced ? 4.74 : back ? 6.2 - 5 * run : 1.2 + 5 * run;
  const direction = back ? Math.PI : 0;
  return {
    x: 0.32,
    z,
    hunter: true,
    role: "Silencer",
    yaw: reduced ? Math.PI : direction + Math.PI,
    motion: !reduced && phase < 3 ? "Walk" : "Idle",
    direction,
    stride: (5 * run) / strideLength.Walk,
  };
}
