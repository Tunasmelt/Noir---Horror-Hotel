// Only control intent enters the simulation. This accepts 0/1 flags from the
// browser's keyboard controls and sequence-less local scripted test clients.
const flags = ["run", "low", "light", "use", "vault"];
const inputKeys = ["seq", "x", "z", "yaw", "pitch", "lean", ...flags];
const keys = new Set(["start", "prepare", "ready", "fillBots", "difficulty", ...inputKeys]);
const axis = (v) => v === -1 || v === 0 || v === 1;
const flag = (v) => v === true || v === false || v === 0 || v === 1;
const present = (o, k) => Object.hasOwn(o, k);

export function decodePacket(raw, binary = false) {
  if (binary) return null;
  let k;
  try {
    k = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!k || typeof k !== "object" || Array.isArray(k) ||
      !Object.keys(k).every((key) => keys.has(key))) return null;
  if (present(k,"fillBots") || present(k,"difficulty")) {
    if (Object.keys(k).length!==2 || typeof k.fillBots!=="boolean" ||
        !["easy","normal","hard"].includes(k.difficulty)) return null;
    return {kind:"bots",fillBots:k.fillBots,difficulty:k.difficulty};
  }
  if (present(k, "seq") && (!Number.isSafeInteger(k.seq) || k.seq < 0)) return null;
  if (flags.some((key) => present(k, key) && !flag(k[key]))) return null;
  if (present(k, "x") && !axis(k.x) || present(k, "z") && !axis(k.z) ||
      present(k, "lean") && !axis(k.lean) ||
      present(k, "yaw") && (!Number.isFinite(k.yaw) || Math.abs(k.yaw) > 1e6) ||
      present(k, "pitch") && !Number.isFinite(k.pitch)) return null;
  // The diagnostic clients may attach ordinary input keys to a control
  // command. Validate them, but never carry any movement into that command.
  if (present(k, "start")) {
    if (k.start !== true || present(k, "ready") ||
        present(k, "prepare") && typeof k.prepare !== "boolean") return null;
    return { kind: "start", prepare: k.prepare === true };
  }
  if (present(k, "prepare")) return null;
  if (present(k, "ready")) {
    if (typeof k.ready !== "string" || !k.ready.length || k.ready.length > 64) return null;
    return { kind: "ready", round: k.ready };
  }
  if (!axis(k.x) || !axis(k.z) || !Number.isFinite(k.yaw)) return null;
  return {
    kind: "input",
    seq: k.seq || 0,
    x: k.x, z: k.z, yaw: k.yaw,
    pitch: Math.max(-1.54, Math.min(1.3, k.pitch ?? 0)),
    lean: k.lean || 0,
    ...Object.fromEntries(flags.map((key) => [key, !!k[key]])),
  };
}
