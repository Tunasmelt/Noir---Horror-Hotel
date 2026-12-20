// The hand and shadow-casting spot share the same delayed aim.
const clamp = (n, max) => Math.max(-max, Math.min(n, max));
import { lit, canHoldLamp } from "../../shared/battery.js";
export { lit };
export function flashlight() {
  let previous,
    stowed = false,
    lastYaw,
    lastPitch,
    lag = 0,
    vertical = 0,
    raised = 0,
    elapsed = 1;
  return (p, yaw, pitch, dt, pose, reduced = false) => {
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
    if (automatic || stowed) elapsed = 1;
    else if (previous !== undefined && previous !== on && canHoldLamp(p))
      elapsed = 0;
    stowed = automatic;
    previous = on;
    elapsed = Math.min(1, elapsed + dt / 0.31);
    const press =
      reduced || elapsed >= 1 ? 0 : Math.sin(Math.PI * elapsed) ** 2;
    const dx = yaw - (lastYaw ?? yaw),
      dy = pitch - (lastPitch ?? pitch);
    const reset = reduced || !on || Math.abs(dx) > 0.75 || Math.abs(dy) > 0.65;
    lag = reset ? 0 : clamp((lag + dx) * Math.exp(-dt * 12), 0.115);
    vertical = reset ? 0 : clamp((vertical + dy) * Math.exp(-dt * 14), 0.083);
    lastYaw = yaw;
    lastPitch = pitch;
    raised += (Number(on) - raised) * (reduced ? 1 : 1 - Math.exp(-dt * 13));
    return {
      on,
      press,
      raised,
      x: lag + pose.sway * 0.012 + 0.009 * (pose.pump || 0),
      y:
        -vertical -
        0.064 * (pose.brake || 0) +
        pose.bob * 0.008 +
        0.015 * (pose.breath || 0) -
        0.022 * (pose.fatigue || 0) -
        0.012 * (pose.pump || 0) -
        press * 0.023,
      power: on
        ? (15 + 34 * raised) *
          (0.53 + 0.47 * Math.min(1, (p.battery ?? 100) / 15))
        : 0,
    };
  };
}
