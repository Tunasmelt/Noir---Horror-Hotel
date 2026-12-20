// Host requests a preparation phase for browser rounds. Each seat acknowledges
// its own first rendered frame. No input received here carries into play.
export function assemble(room, round, deadline) {
  room.preparing = { round, deadline, ready: new Set(), ticks: 75 };
}
export function assemblyTick(room, now, paused) {
  const a = room.preparing;
  if (!a) return;
  if (room.game.end) {
    delete room.preparing;
    return;
  }
  const ready = a.ready.size,
    complete = ready === room.clients.size;
  if (!complete && now >= a.deadline) {
    // A failed download must not cost anyone a turn.
    room.rotation.unshift(room.game.players.map((p) => p.id));
    room.game.end = "Loading timed out · Restart round";
    delete room.preparing;
    return;
  }
  if (complete && !paused && a.ticks === 0) {
    delete room.preparing;
    return;
  }
  const seconds = complete ? Math.ceil(a.ticks / 25) : 0;
  if (complete && !paused) a.ticks--;
  return { round: a.round, ready, seconds };
}
