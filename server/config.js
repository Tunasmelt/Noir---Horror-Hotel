// Capacity ceilings are operator settings, not verified hosting capacities.
function integer(env, key, fallback, min, max) {
  if (env[key] === undefined) return fallback;
  const value = Number(env[key]);
  if (!/^\d+$/.test(env[key]) || !Number.isSafeInteger(value) || value < min || value > max)
    throw new Error(key + " must be an integer from " + min + " to " + max);
  return value;
}

export function serverOptions(env = process.env) {
  const maxRooms = integer(env, "NOIR_MAX_ROOMS", 64, 1, 512);
  const maxSeats = integer(env, "NOIR_MAX_SEATS", maxRooms * 6, 2, maxRooms * 6);
  const origins = new Set((env.NOIR_ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean));
  for (const origin of origins) {
    let url;
    try { url = new URL(origin); } catch {}
    if (!url || !["http:", "https:"].includes(url.protocol) || origin !== url.origin)
      throw new Error("NOIR_ALLOWED_ORIGINS must contain exact HTTP(S) origins");
  }
  return {
    maxRooms, maxSeats, origins,
    maxBots: integer(env, "NOIR_MAX_BOTS", Math.min(30,maxRooms*5), 0, maxRooms*5),
    lobbyIdleMs: integer(env, "NOIR_LOBBY_IDLE_MS", 1800000, 1000, 86400000),
    detailedHealth: integer(env, "NOIR_HEALTH_DETAIL", 0, 0, 1) === 1,
  };
}
