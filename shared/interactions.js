import { equipmentAction, serviceStep } from "./serviceWing.js";
import { houseAction, houseStep } from "./house.js";
import { changeCover } from "./cover.js";
import { operation, atPhone, receiverHome } from "./stations.js";
import { storage, wardrobe } from "./fixtures.js";
import { atBell, bell } from "./bell.js";
import {
  lifts,
  hiding,
  breaker,
  monitor,
  phone,
  dist,
  visible,
} from "./world.js";
export const power = (s) => !(s.dark > 0);
export function service(s, p) {
  const close = (q) => dist(p, q) < 1.53 && visible(s, p, q);
  const house = equipmentAction(s, p) ?? houseAction(s, p);
  if (house) return house;
  const lift = lifts.find(close);
  if (lift)
    return operation(
      s,
      p,
      "lift" + lifts.indexOf(lift),
      lift,
      "Lift to " + lift.name,
    );
  if (close(breaker)) {
    if (p.hunter && power(s) && !(s.cool > 0))
      return operation(s, p, "breaker", breaker, "Cut power", "cut");
    if (!p.hunter && !power(s))
      return operation(
        s,
        p,
        "breaker",
        breaker,
        "Restart generator",
        "restart",
      );
    return operation(s, p, "breaker", breaker, "Check generator", "check");
  }
  if (!p.hunter && close(monitor))
    return operation(
      s,
      p,
      "cctv",
      monitor,
      power(s) ? "View corridor camera" : "Check camera",
      power(s) ? "view" : "check",
    );
  const j = hiding.findIndex(close);
  if (j >= 0) {
    const name = hiding[j].name;
    const hidden = s.players.find((q) => q.hidden === j || q.cover?.spot === j);
    if (p.hunter)
      return [
        "Search " + name,
        null,
        wardrobe(j)?.point ?? { x: hiding[j].x, z: hiding[j].z, y: 0.48 },
        { ...wardrobe(j), searchSpot: j },
      ];
    if (!hidden)
      return [
        "Hide " + (name === "bed" ? "under bed" : "in " + name),
        () => changeCover(p, j, true),
        wardrobe(j)?.point,
        { ...wardrobe(j), hideSpot: j },
      ];
  }
  if (atBell(s, p)) {
    if (s.bell?.remaining > 0) return;
    return ["Ring desk bell", null, { ...bell }, { bell: true }];
  }
  if (atPhone(s, p))
    return ["Check telephone", null, receiverHome, { station: "phone" }];
  return storage(s, p);
}
export function tickHotel(s, dt) {
  if (s.bell) s.bell.remaining = Math.max(0, s.bell.remaining - dt);
  s.dark = Math.max(0, (s.dark || 0) - dt);
  s.cool = Math.max(0, (s.cool || 0) - dt);
  if (s.time <= s.nextFault) {
    s.dark = Math.max(14, s.dark);
    for (const q of s.players) q.camera = false;
    s.nextFault -= 120 + Math.floor(Math.random() * 65);
  }
  serviceStep(s, dt);
  houseStep(s, dt);
  for (const p of s.players)
    if (p.note) {
      p.noteTime = (p.noteTime ?? 3) - dt;
      if (p.noteTime < 0) {
        delete p.note;
        delete p.noteTime;
      }
    }
}
