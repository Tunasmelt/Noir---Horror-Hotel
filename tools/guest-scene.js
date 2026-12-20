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
    ["101   /   Lark", -10.42, -6.19, 0.08, -0.19],
    ["102   /   Finch", -10.45, 3.81, 0.08, -0.19],
    ["103   /   Heron", -9.54, -18.72, 0.66, -0.18],
    ["104   /   Swift", -4.38, -18.6, -0.57, -0.18],
    ["Heron   /   Search", -11.51, -19.24, 0, -0.58],
    ["Swift   /   Search", -3.34, -19.24, 0, -0.58],
    ["Swift   /   Hide", -5.05, -16.53, -Math.PI / 2, -0.21],
    ["Heron   /   Hide", -8.95, -16.53, Math.PI / 2, -0.21],
    ["103   /   North Arcade", -7.37, -18.22, 2.04, -0.24],
    ["104   /   East passage", -4.97, -18.43, -2.12, -0.24],
    ["103   /   Typewriter", -11.13, -19.64, 0.14, -0.34],
    ["104   /   Camera", -3.60, -19.64, -0.25, -0.34],
  ];
  let last = -1;
  return (index) => {
    const id = Math.floor(index / 100),
      frame = index % 100;
    let [title, x, z, yaw, pitch] = shots[id];
    if (id < 4 || id === 8 || id === 9) yaw += (frame - 9) * 0.023;
    Object.assign(p, {
      x,
      z,
      yaw,
      pitch,
      light: true,
      motion: "Idle",
      hidden: null,
      gesture: null,
      cover: null,
      note: null,
    });
    s.fixtures = {};
    if (id >= 4 && id <= 7 && frame >= 3) {
      const a = action(s, p);
      if (!a) throw Error("missing action " + title);
      a[1]();
      for (let j = 3; j < frame; j++) resolve(s, 0.05);
      if (id === 6 && frame > 17) p.yaw += Math.min(0.83, (frame - 17) * 0.067);
      if (id === 7 && frame > 17) p.yaw -= Math.min(0.83, (frame - 17) * 0.067);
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
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.12", 24, 26);
    ctx.fillStyle = "#fff4dc";
    ctx.font = "28px Georgia";
    ctx.fillText(title, 23, 60);
    if (p.note) {
      ctx.font = "19px Georgia";
      ctx.fillStyle = "#130c09e0";
      ctx.fillRect(19, 477, ctx.measureText(p.note).width + 36, 42);
      ctx.fillStyle = "#ffe7b2";
      ctx.fillText(p.note, 37, 505);
    }
    return {
      image: out.toDataURL("image/jpeg", 0.96).split(",")[1],
      title,
      room: place(p),
      lite: liteMode(),
    };
  };
}
