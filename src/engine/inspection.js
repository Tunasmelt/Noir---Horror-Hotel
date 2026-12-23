import { durations, gesture } from "../../shared/gestures.js";
import { ease } from "../../shared/props.js";

// The server owns the pickup. This state only extends the visible part of
// an awarded gesture. Never write it into a snapshot, prediction or inventory.
export function inspection() {
  let held, last;
  function reset() {
    held = last = undefined;
  }
  function step(s, p, down, dt, reduced = false) {
    const g = p.gesture;
    const id = g?.cell ?? g?.record;
    const invalid =
      s.end ||
      p.vault ||
      p.caught ||
      p.out ||
      p.hidden != null ||
      p.camera ||
      p.motion === "Sprint" || p.cover ||
      p.gesture?.kind === "assist" || p.motion === "Crawl" || p.motion === "Prone";
    if (invalid) {
      reset();
      return;
    }
    if (held && g && held.id !== id) reset();
    if (!g) last = undefined;
    if (
      !held &&
      down &&
      g?.kind === "collect" &&
      g.collected &&
      id != null &&
      id !== last &&
      gesture(p).progress >= 0.66
    ) {
      held = { id, original: { ...g }, amount: 0, release: 0, closing: false };
      last = id;
    }
    if (!held) return;
    const awarded = held.original.cell
      ? s.taken.includes(held.id)
      : s.found.includes(held.id);
    if (!awarded) {
      reset();
      return;
    }
    if (!down) held.closing = true;
    if (held.closing) {
      held.release += dt / 0.255;
      if (held.release >= 1) {
        held = undefined;
        return;
      }
    } else held.amount = reduced ? 1 : Math.min(1, held.amount + dt / 0.24);
    const u = 0.71 + 0.29 * Math.max(0, (held.release - 0.23) / 0.77);
    return {
      gesture: { ...held.original, remaining: durations.collect * (1 - u) },
      mix: ease(0, 1, held.amount) * (1 - ease(0, 0.65, held.release)),
      kind: held.original.cell ? "battery" : "record",
      active: !held.closing,
    };
  }
  return { step, reset };
}
