import { createScene } from "../src/engine/scene.js";
import { start, action, resolve } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { liteMode } from "../src/engine/quality.js";
const views = [
  "Capture",
  "Release from capture",
  "Capture",
  "Rescue",
  "Wardrobe",
  "Under the bed",
  "Passing in the gallery",
  "Inside the wardrobe",
  "Under the bed",
];
export function sequence(id, f) {
  const s = start([0, 1, 2, 3]),
    [h, a, b, c] = s.players;
  s.time = 889;
  for (const p of s.players)
    Object.assign(p, { x: 0, z: 18, light: false, motion: "Idle", pitch: 0 });
  let viewer = c;
  const actor = id % 2 ? b : h;
  Object.assign(actor, {
    x: 0,
    z: 5.68,
    yaw: 0,
    pitch: id === 1 ? -0.61 : id % 2 ? -0.46 : -0.21,
    light: true,
  });
  Object.assign(a, { x: 0, z: 4.46, yaw: Math.PI, light: true, pitch: -0.55 });
  Object.assign(c, { x: 2.27, z: 5.25, yaw: 1.43, pitch: -0.25, light: true });
  const simulate = (seconds) => {
    for (let dt = seconds; dt > 1e-8; dt -= 0.02)
      resolve(s, Math.min(dt, 0.02));
  };
  if (id < 4) {
    if (id % 2)
      Object.assign(a, { caught: true, motion: "Captured", light: false });
    if (id < 2) viewer = actor;
    if (f >= 4) {
      const k = action(s, actor);
      if (k?.[0] !== (id % 2 ? "Rescue" : "Capture"))
        throw Error("partner blocked");
      k[1]();
      simulate((f - 4) / 26);
    }
  } else if (id === 6) {
    Object.assign(c, { x: 2.1, z: 6.5, yaw: 0.87, pitch: -0.22 });
    Object.assign(a, { x: -0.11, z: 6.85, yaw: 0, light: true, pitch: -0.54 });
    Object.assign(b, {
      x: 0.11,
      z: 3.2,
      yaw: Math.PI,
      light: true,
      pitch: -0.55,
    });
    h.z = 18;
    for (let j = 0; j < f; j++)
      for (const p of [a, b])
        move(
          s,
          p,
          { x: 0, z: -1, yaw: p.yaw, light: true, pitch: -0.55 },
          1 / 25,
        );
  } else {
    const bed = id === 5 || id === 8;
    Object.assign(
      a,
      bed
        ? { x: -8.93, z: 6.39, yaw: Math.PI / 2, pitch: -0.36 }
        : { x: -5.47, z: 2.42, yaw: 0, pitch: -0.19 },
    );
    Object.assign(
      c,
      bed
        ? { x: -8.34, z: 4.06, yaw: 2.51, pitch: -0.47 }
        : { x: -6.97, z: 3.48, yaw: -0.69, pitch: -0.29 },
    );
    if (id >= 7) viewer = a;
    if (f >= 4) {
      const k = action(s, a);
      if (!k?.[0].startsWith("Hide")) throw Error("cover unavailable");
      k[1]();
      simulate(Math.min(f - 4, 27) / 24);
      if (f >= 31) {
        action(s, a)[1]();
        simulate((f - 31) / 24);
      }
    }
  }
  return { s, viewer };
}
export async function prepare() {
  const canvas = document.createElement("canvas"),
    out = document.createElement("canvas"),
    ctx = out.getContext("2d");
  out.width = 960;
  out.height = 540;
  let clock = 0,
    err,
    cast,
    last = -1,
    eye;
  performance.now = () => clock;
  const game = createScene(
    canvas,
    true,
    (e) => (err = e),
    (_, loaded, camera) => {
      cast = loaded;
      eye = camera;
    },
  );
  for (const i of [2, 0, 1, 7]) {
    const { s, viewer: v } = sequence(i, 0);
    game.render(s, v, v.yaw, v.pitch);
  }
  for (let n = 0; n < 140 && cast.size < 4 && !err; n++)
    await new Promise((r) => setTimeout(r, 100));
  if (err || cast.size < 4) throw err || Error("Missing rigs");
  await new Promise((r) => setTimeout(r, 450));
  return async (index) => {
    const id = Math.floor(index / 100),
      frame = index % 100,
      { s, viewer: v } = sequence(id, frame);
    for (let n = 0; n < (last === id ? 1 : 4); n++) {
      // Single-frame review can switch roles on consecutive calls.
      // Allow the new view rig's GLB to finish loading between draws.
      if (n === 1) await new Promise((r) => setTimeout(r, 500));
      clock += 42;
      game.render(s, v, v.yaw, v.pitch);
    }
    last = id;
    if (err) throw err;
    ctx.drawImage(canvas, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, 100);
    g.addColorStop(0, "#070709f7");
    g.addColorStop(1, "#07070900");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 100);
    ctx.fillStyle = "#e9c58f";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.9.8", 24, 26);
    ctx.textAlign = "right";
    ctx.fillText(
      (v.id === 3 ? "OBSERVER" : "FIRST PERSON") +
        "     /     " +
        (liteMode() ? "LITE" : "FULL"),
      936,
      26,
    );
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff4dc";
    ctx.font = "28px Georgia";
    ctx.fillText(views[id], 23, 60);
    const a = s.players[1],
      rig = cast.get(a.role).scene;
    return {
      image: out.toDataURL("image/jpeg", 0.955).split(",")[1],
      shown: v === a ? "local" : rig.visible,
      height: eye.position.y.toFixed(3),
      x: rig.position.x.toFixed(3),
      z: rig.position.z.toFixed(3),
      caught: !!a.caught,
      hidden: a.hidden,
    };
  };
}
