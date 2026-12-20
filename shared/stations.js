import { equipment, operateEquipment, serviceStep } from "./serviceWing.js";
import { panels } from "./foyer.js";
import { pressHouse } from "./house.js";
import { liftArrival } from "./spacing.js";
import { placements } from "./placements.js";
import {
  dist,
  visible,
  phone,
  lifts,
  terminal,
  breaker,
  monitor,
} from "./world.js";
import { ease } from "./props.js";

export const telephone = placements.find((p) => p.model === "telephone");
const handZ = -0.08 * telephone.scale;
export const receiverHome = {
  x: telephone.x + handZ * Math.sin(telephone.yaw),
  y: telephone.y + 0.247 * telephone.scale,
  z: telephone.z + handZ * Math.cos(telephone.yaw),
};
export function reachable(s, p, front, target, max = 1.53, cos = 0.65) {
  const dx = target.x - p.x,
    dz = target.z - p.z;
  return (
    dist(p, front) < max &&
    visible(s, p, front) &&
    (Math.hypot(dx, dz) < 0.18 ||
      -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz > cos * Math.hypot(dx, dz))
  );
}
export function atPhone(s, p) {
  return (
    p.z > -6.03 &&
    reachable(s, p, phone, receiverHome, 1.45, 0.935) &&
    !s.players.some((q) => q !== p && q.gesture?.station === "phone")
  );
}
export function phonePose(p) {
  const t = 2.6 - p.gesture.remaining;
  const mix = ease(0.32, 0.93, t) * (1 - ease(1.68, 2.28, t));
  const yaw = p.yaw,
    cs = Math.cos(yaw),
    sn = Math.sin(yaw);
  const x = p.x - 0.195 * cs - 0.46 * sn,
    z = p.z + 0.195 * sn - 0.46 * cs;
  const y = (p.low ? 1.14 : 1.62) - 0.078 + 0.42 * Math.sin(p.pitch || 0);
  return {
    x: receiverHome.x + (x - receiverHome.x) * mix,
    y:
      receiverHome.y +
      (y - receiverHome.y) * mix +
      0.11 * Math.sin(mix * Math.PI),
    z: receiverHome.z + (z - receiverHome.z) * mix,
    yaw:
      telephone.yaw +
      mix *
        Math.atan2(
          Math.sin(yaw - telephone.yaw),
          Math.cos(yaw - telephone.yaw),
        ),
    roll: 1.04 * mix,
    mix,
  };
}
export function advanceStation(s, p, dt) {
  const g = p.gesture;
  if (!g?.station) return;
  if (
    p.caught ||
    p.out ||
    p.camera ||
    p.vault ||
    p.hidden != null ||
    p.motion === "Sprint"
  ) {
    delete p.gesture;
    return;
  }
  if (g.station !== "phone") return advancePanel(s, p, dt);
  if (g.station === "phone") {
    if (!atPhone(s, p)) {
      delete p.gesture;
      return;
    }
    const t = 2.6 - g.remaining + dt;
    if (t >= 0.32) g.committed = true;
    if (t >= 0.75 && !g.heard) {
      g.heard = true;
      p.note = "Recorded message · Both exits are in the courtyard";
      p.noteTime = 3;
    }
    if (t >= 2.28) g.returned = true;
  }
}
export const controls = {
  breaker: { x: -40, y: 1, z: -3.55 },
  radio: { x: 40, y: 1.155, z: -4.264 },
  cctv: { x: 10.84, y: 1.15, z: -7.555 },
};
export function callPoint(l) {
  const dir = l.name === "Reception" ? -1 : 1;
  return { x: l.x + 0.43 * dir, y: 1.32, z: dir > 0 ? -9.443 : 5.42, dir };
}
export function operation(s, p, id, front, label, intent) {
  const target = id.startsWith("lift") ? callPoint(front) : controls[id];
  if (!reachable(s, p, front, target, id === "radio" ? 1.75 : 1.53, 0.51))
    return;
  return [label, null, target, { station: id, intent }];
}
export function travel(g) {
  if (!g) return 0;
  const t = 0.78 - g.remaining;
  return ease(0.22, 0.32, t) * (1 - ease(0.39, 0.52, t));
}
export function leverPosition(s) {
  const pulling = s.players.find(
    (q) =>
      q.gesture?.station === "breaker" &&
      !q.gesture.committed &&
      q.gesture.intent !== "check",
  );
  if (!pulling) return s.dark > 0 ? -1 : 1;
  const g = pulling.gesture;
  const f = ease(0.27, 0.45, 0.78 - g.remaining);
  return (g.intent === "cut" ? 1 : -1) * (1 - 2 * f);
}
export function panelTarget(s, g) {
  if (equipment[g.station])
    return { ...g.target, x: g.target.x + 0.018 * travel(g) };
  if (panels[g.station])
    return { ...g.target, x: g.target.x - g.target.nx * 0.019 * travel(g) };
  if (g.station === "breaker") {
    const y = leverPosition(s);
    return { ...g.target, y: 1 + 0.127 * y, z: -3.55 + 0.068 * (1 - y * y) };
  }
  if (g.station.startsWith("lift") && g.transferred) return;
  return {
    ...g.target,
    z: g.target.z - 0.019 * travel(g) * (g.target.dir || 1),
  };
}
function advancePanel(s, p, dt) {
  const g = p.gesture,
    id = g.station,
    elapsed = 0.78 - g.remaining + dt;
  if (equipment[id]) return operateEquipment(s, p, g, elapsed);
  if (panels[id]) return pressHouse(s, p, g, elapsed);
  const lift = id.startsWith("lift") ? lifts[+id.slice(4)] : null;
  const front = lift ?? { breaker, radio: terminal, cctv: monitor }[id];
  if (g.transferred) return;
  if (!reachable(s, p, front, g.target, id === "radio" ? 1.75 : 1.53, 0.51)) {
    delete p.gesture;
    return;
  }
  const say = (text) => {
    p.note = text;
    p.noteTime = 2;
  };
  if (!g.committed && elapsed >= (id === "breaker" ? 0.45 : 0.31)) {
    if (id === "breaker") {
      if (g.intent === "cut") {
        if (!p.hunter || s.dark > 0 || s.cool > 0) {
          delete p.gesture;
          return;
        }
        s.dark = 40;
        s.cool = 80;
        serviceStep(s, 0);
      } else if (g.intent === "restart") {
        if (p.hunter || !s.dark) {
          delete p.gesture;
          return;
        }
        s.dark = 0;
        say("Power restored");
      } else say(s.dark ? "Power is out" : "Generator online");
    } else if (id === "radio") {
      if (p.hunter || s.sent || s.found.length < 3) {
        delete p.gesture;
        return;
      }
      s.sent = true;
      s.gateAge = 0;
      say("Signal sent · Courtyard unlocked");
    } else if (id === "cctv" && s.dark > 0) say("No power");
    g.committed = true;
  }
  if (elapsed >= 0.56 && g.committed) {
    if (lift) {
      const spot = liftArrival(s, p, ...lift.to);
      if (!spot) {
        say("Landing blocked");
        delete p.gesture;
        return;
      }
      Object.assign(p, spot);
      delete p.heading;
      p.motion = "Idle";
      p.boost = 0;
      g.transferred = true;
    } else if (id === "cctv") {
      if (g.intent === "view" && !s.dark && !p.hunter) p.camera = true;
      else say("No power");
      delete p.gesture;
    }
  }
}
