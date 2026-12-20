// Simulation seconds only. The client predictor uses these same rules.
export const vaultCost = 22,
  resumeEnergy = 30;
export function spend(p, cost) {
  p.energy = Math.max(0, p.energy - cost);
  p.recovery = 0.65;
  if (p.energy < 1e-7) {
    p.energy = 0;
    p.tired = true;
    p.boost = 0;
  }
}
export function recover(p, dt) {
  const wait = Math.min(dt, p.recovery || 0);
  p.recovery = Math.max(0, (p.recovery || 0) - dt);
  p.energy = Math.min(100, p.energy + (dt - wait) * 14);
  if (p.energy >= resumeEnergy) p.tired = false;
}
