import { advancePartner, updateReaction } from "./partner.js";
import { tickGesture } from "./gestures.js";
// One solo drill. The pursuer shares movement, stamina and capture checks
// with human players. It knows this route, not the hotel's other floors.
import { action, start } from "./match.js";
import { move } from "./movement.js";
import { dist, lifts } from "./world.js";
import { pursuit } from "./pursuit.js";
import { vaultReady } from "./vault.js";

export const deadline = 8;
const goal = lifts.find((q) => q.name === "Roof");
export function chaseState(appearance, best) {
  const s = start([0, 1]);
  const [hunter, p] = s.players;
  Object.assign(hunter, { x: 0, z: 12.85, yaw: 0 });
  Object.assign(p, { x: 0, z: 8.2, yaw: 0, appearance });
  s.trial = { elapsed: 0, best };
  s.nextFault = -1;
  return s;
}
export function chaseStep(s, k, dt) {
  const [hunter, p] = s.players,
    t = s.trial;
  updateReaction(p, dt);
  if (t.result) {
    tickGesture(hunter, dt);
    // Stop scoring immediately but finish any vault already in progress.
    for (const q of s.players)
      if (q.vault || q.impact)
        move(s, q, { x: 0, z: 0, yaw: q.yaw, light: q.light }, dt);
    return;
  }
  if (!t.elapsed && !k.x && !k.z) {
    p.light = k.light;
    p.yaw = k.yaw;
    return;
  }
  t.elapsed += dt;
  move(s, p, k, dt);
  if (p.vault && p.vault.to < -7) t.crossing = true;
  if (t.crossing && !p.vault && p.z < -7) t.cleared = true;
  const input = pursuit(s, hunter, p, dt);
  move(s, hunter, input, dt);
  const catchPlayer = action(s, hunter);
  if (catchPlayer?.[0] === "Capture") {
    catchPlayer[1]();
  }
  advancePartner(s, hunter, dt);
  tickGesture(hunter, dt);
  if (p.caught) {
    t.result = "Caught";
  } else if (t.elapsed > deadline) t.result = "Time up";
  else if (t.cleared && dist(p, goal) < 1.53 && !p.vault) {
    t.result = "Escaped";
    t.best = Math.min(t.best || Infinity, t.elapsed);
  }
  if (t.result) {
    if (!hunter.vault) hunter.motion = "Idle";
    if (!p.vault) p.motion = p.caught ? "Captured" : "Idle";
    p.boost = 0;
  }
}
export function chaseHud(s) {
  const [hunter, p] = s.players,
    t = s.trial;
  const gap = dist(p, hunter).toFixed(1);
  const time = t.elapsed.toFixed(t.result ? 2 : 1);
  const best = t.best ? " · Best " + t.best.toFixed(2) + "s" : "";
  const objective = t.result
    ? t.result + " · " + time + "s" + best
    : !t.elapsed
      ? "Beat the Silencer to the roof lift"
      : "Silencer " + gap + " m away · " + time + " / " + deadline + "s";
  const hint = t.result
    ? "Retry with Use or E"
    : !t.elapsed
      ? "Hold Run + forward to start"
      : p.vault || t.cleared
        ? "Move right to the roof lift →"
        : vaultReady(s, p)
          ? "Vault now · Space or Vault"
          : "Sprint straight to the desk";
  return { objective, hint };
}
