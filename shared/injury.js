// Rescue leaves a temporary penalty. C switches to a low crawl.
export function injury(p, dt) {
  if (p.injured > 0) p.injured = Math.max(0, p.injured - dt);
}
export function crawlPose(phase, walking) {
  const stride = Number(walking) * Math.sin(phase);
  return {
    hips: 0.395 + 0.011 * Math.cos(phase * 2),
    spine: 1.42,
    head: -1.16,
    limbs: [-1, 1].map((side) => ({
      thigh: -0.94 + side * stride * 0.26,
      shin: 2.38 - side * stride * 0.26,
      arm: -1.24 - side * stride * 0.39,
      forearm: -0.42 + 0.16 * side * stride,
    })),
  };
}
