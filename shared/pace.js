// Integrate the ramp exactly, including a tick that crosses the speed cap.
// Walking responds immediately. Releasing movement or changing stance brakes.
export function sprintDistance(p, run, dt) {
  const start = p.boost || 0,
    end = run ? 1 : 0;
  const duration = run ? 0.32 : 0.16;
  const changing = Math.min(dt, Math.abs(end - start) * duration);
  p.boost =
    changing === dt
      ? Math.max(0, Math.min(1, start + ((run ? 1 : -1) * dt) / duration))
      : end;
  const area = (start + p.boost) * 0.5 * changing + end * (dt - changing);
  return 3.3 * dt + 2.4 * area;
}

// Turn inertia applies only at speed. Travel is the mean heading over the
// interval. The persistent heading is its end value, so prediction can replay it.
export function steer(p, x, z, dt) {
  const last = p.heading;
  p.heading = { x, z, dx: x, dz: z };
  if (!p.boost || !last) return { x, z };
  const dot = Math.max(-1, Math.min(1, last.x * x + last.z * z));
  p.boost *= (1 + dot) * 0.5;
  const tau = 0.061;
  const decay = Math.exp(-dt / tau);
  const average = dt ? ((1 - decay) * tau) / dt : 1;
  const sx = last.dx - x,
    sz = last.dz - z;
  p.heading.dx = x + sx * decay;
  p.heading.dz = z + sz * decay;
  return { x: x + sx * average, z: z + sz * average };
}
