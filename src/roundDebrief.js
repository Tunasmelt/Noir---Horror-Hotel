import { outcome } from "./engine/outcome.js";
import { BUILD_VERSION } from "./buildVersion.js";

// The server snapshot owns the result. A lobby joiner who did not take part
// must not receive a debrief for the previous round. Never serialize the
// snapshot, session, room code, reconnect token or seat identifiers.
export function completedRound(state, seatId) {
  if (!state?.end || !state.players.some((p) => p.id === seatId)) return null;
  return {
    schema: "noir-round-v1",
    build: BUILD_VERSION,
    players: state.players.length,
    ...(state.players.some(p=>p.bot)?{mode:"mixed",bots:state.players.filter(p=>p.bot).length}:{}),
    round: outcome(state),
  };
}

export function formatElapsed(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
