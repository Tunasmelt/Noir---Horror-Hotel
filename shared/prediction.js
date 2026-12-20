import { move } from "./movement.js";
import { canHoldLamp } from "./battery.js";

// Bridge the frames before the next input packet. Never spend a cell here.
export function previewLamp(p, requested) {
  if (requested === undefined) return p;
  const light = requested && canHoldLamp(p) && (p.battery ?? 100) > 0;
  return p.light === light ? p : { ...p, light };
}

// Replay at most 160 ms of unacknowledged movement on a copy. Actions,
// transitions, possession of evidence and round state remain server-only.
export function prediction() {
  let pending = [],
    seq = 0;
  return {
    record(k) {
      const packet = { ...k, seq: ++seq };
      pending.push(packet);
      if (pending.length > 4) pending.shift();
      return packet;
    },
    clear() {
      pending = [];
    },
    read(s, p, ack) {
      pending = pending.filter((k) => k.seq > ack);
      if (
        p.hidden != null ||
        p.cover ||
        p.camera ||
        p.caught ||
        p.out ||
        p.vault ||
        s.end
      ) {
        pending = [];
        return p;
      }
      if (!pending.length) return p;
      const copy = { ...p, queuedVault: undefined };
      for (const k of pending)
        move(s, copy, { ...k, vault: false, use: false }, 0.04);
      return copy;
    },
  };
}
