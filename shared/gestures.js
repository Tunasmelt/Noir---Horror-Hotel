import { ease } from "./props.js";
export const durations = {
  listen: 2.6,
  operate: 0.78,
  push: 0.7,
  pull: 0.72,
  collect: 0.82,
  assist: 0.85,
  press: 0.41,
  search: 0.82,
};
export function startGesture(p, label) {
  const kind =
    label === "Open door"
      ? "push"
      : label === "Close door"
        ? "pull"
        : label === "Collect record" || label === "Take battery"
          ? "collect"
          : /Rescue|Capture/.test(label)
            ? "assist"
            : label.startsWith("Search")
              ? "search"
              : "press";
  p.gesture = { kind, remaining: durations[kind] };
}
export function tickGesture(p, dt) {
  if (p.gesture && (p.gesture.remaining -= dt) <= 0) delete p.gesture;
}
const rest = Object.freeze({
  reach: 0,
  twist: 0,
  support: 0,
  grip: 0,
  sweep: 0,
  retract: 0,
  point: 0,
  progress: 0,
});
export function gesture(p) {
  const g = p?.gesture;
  if (!g || p.caught || p.out || p.vault || !durations[g.kind]) return rest;
  const kind = g.kind,
    u = Math.max(0, Math.min(1, 1 - g.remaining / durations[kind]));
  const hold = (a, b) => ease(0, a, u) * (1 - ease(b, 1, u));
  if (kind === "assist") {
    const t = u * durations.assist;
    const start = p.hunter ? 0.3 : 0.38;
    const reach = ease(0, start, t) * (1 - ease(0.51, 0.84, t));
    const support = ease(0.035, start + 0.01, t) * (1 - ease(0.48, 0.77, t));
    return {
      ...rest,
      progress: u,
      reach,
      support,
      grip:
        ease(0.13, start + 0.01, t) *
        (1 - ease(0.5, 0.68, t)) *
        (p.hunter ? 0.8 : 0.4),
      twist: (p.hunter ? -0.15 : 0.11) * reach,
    };
  }
  if (kind === "operate") {
    const t = u * durations.operate,
      lever = g.station === "breaker";
    const reach =
      ease(0, lever ? 0.23 : 0.24, t) *
      (1 - ease(lever ? 0.49 : 0.38, lever ? 0.74 : 0.55, t));
    return {
      ...rest,
      progress: u,
      reach,
      point: lever ? 0 : reach,
      grip: lever ? ease(0.12, 0.25, t) * (1 - ease(0.47, 0.6, t)) : 0,
    };
  }
  if (kind === "listen") {
    const t = u * durations.listen;
    return {
      ...rest,
      progress: u,
      reach: ease(0, 0.26, t) * (1 - ease(2.35, 2.6, t)),
      grip: ease(0.12, 0.27, t) * (1 - ease(2.29, 2.44, t)),
    };
  }
  if (g.fixture?.startsWith("ward") && !p.hunter) {
    // Let go before turning into the gap between the two fronts.
    const t = u * durations.search;
    const reach = ease(0, 0.102, t) * (1 - ease(0.16, 0.285, t));
    return {
      ...rest,
      progress: u,
      reach,
      grip: ease(0.046, 0.108, t) * (1 - ease(0.156, 0.231, t)),
    };
  }
  if (g.fixture) {
    const reach = ease(0, 0.29, u) * (1 - ease(0.62, 0.94, u));
    return {
      ...rest,
      progress: u,
      reach,
      grip: ease(0.19, 0.32, u) * (1 - ease(0.59, 0.8, u)),
    };
  }
  if (g.returnCatch) {
    const reach = ease(0, 0.31, u) * (1 - ease(0.48, 0.78, u));
    return { ...rest, progress: u, reach, point: reach, twist: -0.12 * reach };
  }
  if (g.door != null) {
    const pushing = kind === "push";
    const reach = pushing
      ? hold(0.31, 0.46) * (1 - ease(0.46, 0.64, u))
      : hold(0.42, 0.72);
    const grip =
      ease(0.19, 0.34, u) *
      (1 - ease(pushing ? 0.46 : 0.71, pushing ? 0.64 : 0.92, u));
    return {
      ...rest,
      progress: u,
      reach,
      grip,
      twist: (pushing ? 0.38 : -0.38) * grip,
    };
  }
  const reach =
    kind === "push"
      ? hold(0.34, 0.68)
      : kind === "search"
        ? hold(0.2, 0.78)
        : kind === "pull"
          ? hold(0.26, 0.55)
          : hold(0.39, 0.55);
  const curl = ease(0.2, 0.42, u) * (1 - ease(0.71, 0.97, u));
  const grip =
    { collect: 1, push: 0.8, pull: 0.91, assist: 0.46, search: 0.26 }[kind] *
      curl || 0;
  const sweep = kind === "search" ? Math.sin(u * Math.PI * 4) * reach : 0;
  const twist =
    { push: 0.37, pull: -0.54, collect: 0.56, assist: 0.09, press: -0.13 }[
      kind
    ] * curl || sweep * 0.48;
  return {
    reach,
    twist,
    support: 0,
    grip,
    sweep,
    point: kind === "press" ? reach : 0,
    retract: ["pull", "collect"].includes(kind)
      ? ease(0.43, 0.76, u) * (1 - ease(0.76, 1, u))
      : 0,
    progress: u,
  };
}
