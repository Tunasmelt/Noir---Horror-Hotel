// The hand and shadow-casting spot share the same delayed aim.
const clamp = (n, max) => Math.max(-max, Math.min(n, max));
import { angleDelta, viewContinuity, motionAllowed } from "./viewMotion.js";
import { lampEffort } from "./exertion.js";
import { lit, canHoldLamp } from "../../shared/battery.js";
export { lit };
export function flashlight() {
  const continuity = viewContinuity();
  let previous,
    stowed = false,
    lastYaw,
    lastPitch,
    lag = 0,
    vertical = 0,
    raised = 0,
    elapsed = 1,
    suspended = true;
  return (p, yaw, pitch, dt, pose, reduced = false) => {
    const cut = continuity(p);
    const on = lit(p);
    const automatic = !!(
      p.motion === "Crawl" ||
      p.motion === "Prone" ||
      p.vault ||
      p.cover ||
      p.hidden != null ||
      p.caught ||
      p.gesture?.partner != null ||
      (p.reaction?.age < 0.045 && !p.reaction.capture)
    );
    if (cut || automatic || stowed) elapsed = 1;
    else if (previous !== undefined && previous !== on && canHoldLamp(p))
      elapsed = 0;
    stowed = automatic;
    previous = on;
    elapsed = Math.min(1, elapsed + dt / 0.31);
    const press =
      reduced || elapsed >= 1 ? 0 : Math.sin(Math.PI * elapsed) ** 2;
    const dx = angleDelta(yaw, lastYaw ?? yaw),
      dy = pitch - (lastPitch ?? pitch);
    const allowed = on && !reduced && motionAllowed(p) && !pose.inspection;
    const reset = cut || suspended || !allowed || Math.abs(dx) > 0.75 || Math.abs(dy) > 0.65;
    const t = Math.max(0, Math.min(.1, dt));
    // Exact response to the mean angular velocity in this render interval.
    const sample = (value, delta, k, max) => {
      const decay = Math.exp(-t * k);
      return clamp(value * decay + (t ? delta / (t * k) * (1 - decay) : 0), max);
    };
    lag = reset ? 0 : sample(lag, dx, 12, .115);
    vertical = reset ? 0 : sample(vertical, dy, 14, .083);
    suspended = !allowed;
    lastYaw = yaw;
    lastPitch = pitch;
    raised += (Number(on) - raised) * (reduced ? 1 : 1 - Math.exp(-dt * 13));
    const effort = lampEffort(pose);
    const room = 1 - Math.max(0, Math.min(1, pose.tuck || 0));
    return {
      on,
      press,
      raised,
      x: room * (lag + pose.sway * 0.012) + effort.x,
      y:
        room * (-vertical - 0.064 * (pose.brake || 0) + pose.bob * 0.008) +
        effort.y -
        press * 0.023,
      power: on
        ? (15 + 34 * raised) *
          (0.53 + 0.47 * Math.min(1, (p.battery ?? 100) / 15))
        : 0,
    };
  };
}
