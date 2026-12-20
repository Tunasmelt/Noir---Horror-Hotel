// Copy only anonymous match totals from the latest authoritative snapshot.
// React can unmount Play before another animation frame sees the result.
export function outcome(s) {
  const finished = ["Investigators escaped", "The Silencer wins"].includes(
    s.end,
  );
  const team = s.players.filter((p) => !p.hunter);
  return {
    result: finished ? s.end : s.end ? "Interrupted" : "Incomplete",
    elapsedSeconds: Math.max(0, Math.min(900, Math.round(900 - s.time))),
    captures: team.reduce((n, p) => n + (p.captures || 0), 0),
    rescues: team.reduce((n, p) => n + (p.rescues || 0), 0),
    escaped: team.filter((p) => p.out).length,
    investigators: team.length,
    records: s.found.length,
    transmitted: !!s.sent,
  };
}
