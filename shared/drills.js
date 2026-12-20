import { start } from "./match.js";
// Isolated two-person stations, with a third seat keeping the exercise alive.
export function partnerDrill(capture, appearance) {
  const s = start([0, 1, 2]);
  const [h, q, r] = s.players;
  const p = capture ? h : r;
  if (!capture) s.players = [r, q];
  Object.assign(p, {
    x: 0,
    z: 5.68,
    yaw: 0,
    pitch: capture ? -0.2 : -0.45,
    appearance: capture ? "Silencer" : appearance,
  });
  Object.assign(q, {
    x: 0,
    z: 4.46,
    yaw: Math.PI,
    pitch: 0,
    caught: !capture,
    light: capture,
    motion: capture ? "Idle" : "Captured",
  });
  if (capture) Object.assign(r, { x: -40, z: 3, light: false });
  s.nextFault = -1;
  s.drill = capture ? "Capture" : "Rescue";
  return s;
}
