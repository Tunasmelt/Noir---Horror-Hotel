// Keep socket ownership and lobby host order separate from gameplay seats.
// A shuffled cycle visits every role exactly once for each connected player.
export function assign(room, ids, random = Math.random) {
  let order = room.rotation;
  if (
    !order?.length ||
    order[0].length !== ids.length ||
    !ids.every((id) => order[0].includes(id))
  ) {
    const deck = ids.slice();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (deck[0] === room.lastHunter && deck.length > 1) {
      const j = 1 + Math.floor(random() * (deck.length - 1));
      [deck[0], deck[j]] = [deck[j], deck[0]];
    }
    order = room.rotation = deck.map((_, i) =>
      deck.slice(i).concat(deck.slice(0, i)),
    );
  }
  const roles = order.shift();
  room.lastHunter = roles[0];
  return roles;
}
