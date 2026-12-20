import { level } from "../shared/levels.js";
import { place, items } from "../shared/world.js";
export function objective(s, p) {
  if (s.drill) return s.drill + " practice";
  if (p.preview) return "Silencer preview";
  if (p.hunter) return s.sent ? "Guard the courtyard" : "Capture investigators";
  if (p.out) return "Escaped";
  if (p.caught) return "Await rescue";
  if (p.recoveryTime > 0)
    return "Break away · " + Math.ceil(p.recoveryTime * 10) / 10 + " s";
  const floor = level(p);
  if (
    floor === "basement" ||
    (floor === "roof" && (s.sent || s.found.length < 3))
  )
    return "Return lift → Reception";
  if (floor === "roof") return "Use the rooftop radio";
  if (p.z < -10)
    return p.z < -14 ? "Reach North Arcade" : "Via 101 or Security";
  if (s.sent) {
    if (p.z > 10)
      return p.x < -1.8
        ? "West exit · Use gate"
        : p.x > 1.8
          ? "East exit · Use gate"
          : "Choose either exit";
    return "Gallery → Courtyard";
  }
  if (s.found.length >= 3)
    return place(p) === "Reception"
      ? "Right lift → Roof"
      : "Reception → Roof lift";
  const room = place(p);
  const i = items.findIndex((q) => place(q) === room);
  if (i !== -1)
    return s.found.includes(i)
      ? "File taken · Search elsewhere"
      : "Find the gold file here";
  if (p.z > 10) return "Return to the Gallery";
  return "Find the gold files";
}
