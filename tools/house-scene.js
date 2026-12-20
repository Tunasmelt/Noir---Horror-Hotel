import { createScene } from "../src/engine/scene.js";
import { action, resolve, start } from "../shared/match.js";
import { blocked, place } from "../shared/world.js";
import { move } from "../shared/movement.js";

import { liteMode } from "../src/engine/quality.js";
export async function prepare() {
  const s = start([0, 1, 2]),
    p = s.players[1];
  const [h, , runner] = s.players;
  h.z = runner.z = 17;
  s.time = 890;
  let err,
    clock = 0;
  performance.now = () => clock;
  const canvas = document.createElement("canvas"),
    out = document.createElement("canvas"),
    ctx = out.getContext("2d");
  out.width = 960;
  out.height = 540;
  let actors;
  const game = createScene(
    canvas,
    true,
    (e) => (err = e),
    (_, cast) => (actors = cast),
  );
  const draw = () => {
    clock += 50;
    game.render(s, p, p.yaw, p.pitch);
    if (err) throw err;
  };
  draw();
  for (let j = 0; j < 100 && actors.size < 2 && !err; j++)
    await new Promise((r) => setTimeout(r, 100));
  if (err || actors.size < 2) throw err || Error("missing actors");
  s.players = [p];
  await new Promise((r) => setTimeout(r, 650));
  const shots = [
    ["Reception", 0, -2.71, 0, 0.015],
    ["Gallery lounge", 0.24, 6.46, -2.21, -0.155],
    ["After hours", 0, 8.88, 0, -0.06],
    ["Shutter control", 2.56, -6.92, -1.69, -0.32],
    ["Staff passage", 6.42, -7.54, 1.27, -0.12],
    ["Gallery switch", -2.4, -1.67, 1.59, -0.32],
    ["House lights", 0.16, 8.7, 0, -0.08],
    ["Gallery dimmed", 0.16, 8.7, 0, -0.08],
    ["Security side", 5.35, -6.74, 1.54, -0.33],
    ["From the lifts", 2.26, -8.11, -1.52, -0.03],
    ["Lounge", -0.2, 6.44, 2.27, -0.14],
    ["Clocks", 0, -7.39, 0, 0.44],
    ["Crossing", 6.64, -8.2, Math.PI / 2, -0.04],
    ["Pursuit through Security", 7.74, -5.68, 1.01, -0.21],
    ["Security open", 6.6, -5.54, 1.42, -0.16],
    ["Staff access", 2.32, -5.46, -1.89, -0.16],
  ];
  let last = -1;
  return (index) => {
    const id = Math.floor(index / 100),
      frame = index % 100;
    let [title, x, z, yaw, pitch] = shots[id];
    const t = frame / 30;
    s.players = [p];
    s.open[2] = id === 14 || id === 15;
    s.hinges = { 2: id === 15 ? -1 : 1 };
    if (id === 13) {
      yaw += 0.42 * Math.min(1, Math.max(0, (frame - 22) / 23));
      s.players = [h, p, runner];
      for (const a of [h, runner]) {
        Object.assign(a, {
          x: a === h ? -0.2 : 2,
          z: -8.2,
          yaw: -Math.PI / 2,
          pitch: -0.35,
          light: true,
          motion: "Idle",
          stride: 0,
          boost: 0,
        });
        let turn = 0;
        for (let j = 0; j < frame; j++) {
          if (a.x > 5.58) turn = Math.min(1, turn + 0.11);
          const yaw = (-(1 + turn) * Math.PI) / 2;
          move(s, a, { x: 0, z: -1, yaw, pitch: -0.35, light: true }, 0.04);
        }
      }
    }
    delete s.shutter;
    delete p.gesture;
    delete p.note;
    s.dark = 0;
    s.dim = id === 7 ? 12 : 0;
    if (id === 0) {
      z -= 1.24 * t;
      yaw += 0.32 * (t - 0.5);
    }
    if (id === 1 || id === 10) yaw += (t - 0.5) * 0.8;
    if (id === 12) x -= t * 4.14;
    if (id === 6) s.dim = frame > 14 ? 10 : 0;
    Object.assign(p, {
      x,
      z,
      yaw,
      pitch,
      light: ![6, 7].includes(id),
      motion: "Idle",
    });
    if ([3, 5, 8].includes(id) && frame >= 4) {
      const a = action(s, p);
      if (!a) throw Error("No switch");
      a[1]();
      for (let i = 4; i < frame; i++) resolve(s, 0.04);
    }
    if (id === 4 || id === 9) {
      s.shutter = {
        drop: Math.max(0, Math.min(1, (frame - 4) / 18, (48 - frame) / 14)),
        remaining: 3,
        lock: 9,
      };
    }
    if (blocked(s, x, z)) throw Error("camera obstruction " + index);
    if (id !== last) {
      for (let j = 0; j < 4; j++) draw();
      last = id;
    }
    draw();
    ctx.drawImage(canvas, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, 95);
    g.addColorStop(0, "#070606f5");
    g.addColorStop(1, "#07060600");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 95);
    ctx.fillStyle = "#e9c58f";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.11", 24, 26);
    ctx.fillStyle = "#fff4dc";
    ctx.font = "28px Georgia";
    ctx.fillText(title, 23, 60);
    return {
      image: out.toDataURL("image/jpeg", 0.96).split(",")[1],
      title,
      room: place(p),
      lite: liteMode(),
    };
  };
}
