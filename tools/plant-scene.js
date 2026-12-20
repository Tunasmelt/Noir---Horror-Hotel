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
    ["B1   /   Generator hall", -40, 2.71, 0, -0.09],
    ["West passage", -45, -2.53, 0, -0.07],
    ["Boiler room", -44.97, -7.31, -0.39, -0.17],
    ["Emergency lights", -44.97, -7.31, -0.39, -0.17],
    ["East crossover", -42.14, -8, -Math.PI / 2, -0.07],
    ["Workshop", -35.09, -7.28, 0.4, -0.19],
    ["Workshop locker", -34.62, -12.54, 0, -0.25],
    ["Main breaker", -40, -2.36, 0, -0.44],
    ["Return lift", -40, 1.06, Math.PI, -0.06],
    ["Back passage", -41.86, -12.5, -Math.PI / 2, -0.07],
    ["Boiler locker", -45.38, -12.54, 0, -0.25],
    ["Power failure", -40, 1.43, 0, -0.16],
  ];
  let last = -1;
  return (index) => {
    const id = Math.floor(index / 100),
      frame = index % 100;
    let [title, x, z, yaw, pitch] = shots[id];
    if ([0, 2, 3, 5, 8, 9].includes(id)) yaw += (frame - 10) * 0.022;
    if (id === 1) z -= 0.21 * frame;
    if (id === 4) x += 0.193 * frame;
    s.dark = [3, 7, 11].includes(id) ? 40 : 0;
    s.players = [p];
    s.fixtures = {};
    Object.assign(p, {
      x,
      z,
      yaw,
      pitch,
      light: ![3, 11].includes(id),
      motion: "Idle",
      hidden: null,
      gesture: null,
      cover: null,
      note: null,
      camera: false,
    });
    if ([6, 7, 10].includes(id) && frame >= 3) {
      const a = action(s, p);
      if (!a) throw Error(title);
      a[1]();
      for (let i = 3; i < frame; i++) resolve(s, 0.05);
    }
    if (blocked(s, x, z)) throw Error("camera obstruction " + index);
    if (id !== last) {
      for (let j = 0; j < 4; j++) draw();
      last = id;
    }
    draw();
    ctx.filter = canvas.style.filter || "none";
    ctx.drawImage(canvas, 0, 0);
    ctx.filter = "none";
    const g = ctx.createLinearGradient(0, 0, 0, 95);
    g.addColorStop(0, "#070606f5");
    g.addColorStop(1, "#07060600");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 95);
    ctx.fillStyle = "#e9c58f";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.14", 24, 26);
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
