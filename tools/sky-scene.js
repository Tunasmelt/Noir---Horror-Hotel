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
    ["R   /   Signal deck", 40, 3.55, 0, 0.08],
    ["West condenser bank", 32.4, 1.07, 0.06, -0.11],
    ["North catwalk", 34, -8, -1.57, -0.09],
    ["Transmit", 40, -3.05, 0, -0.26],
    ["The Hollow Hotel", 3.7, 17.32, 0.43, 0.38],
    ["Fountain court", 0, 10.82, Math.PI, -0.04],
    ["West exit", -4, 16.5, Math.PI, 0.1],
    ["East approach", 4.28, 12.6, Math.PI, -0.07],
    ["Extraction", 4, 18.16, Math.PI, 0.035],
    ["Relay masts", 36, -6.91, -2.14, 0.28],
    ["Rain on stone", 4, 13.4, Math.PI, -0.71],
    ["East exit", 4, 16.5, Math.PI, 0.08],
    ["West gate   /   Silencer", -4, 12.61, Math.PI, -0.12],
    ["East gate   /   Investigator", 4, 12.61, Math.PI, -0.12],
  ];
  let last = -1;
  return (index) => {
    const id = Math.floor(index / 100),
      frame = index % 100;
    let [title, x, z, yaw, pitch] = shots[id];
    if ([0, 1, 4, 5].includes(id)) yaw += (frame - 10) * 0.019;
    if (id === 2) x += frame * 0.23;
    if (id === 7) z += frame * 0.245;
    s.found = [0, 1, 2];
    s.sent = id >= 6;
    s.gateAge = id === 6 ? frame * 0.055 : 1.35;
    s.time = id === 6 ? 890 - frame * 0.055 : 886;
    Object.assign(p, {
      x,
      z,
      yaw,
      pitch,
      light: true,
      motion: "Idle",
      gesture: null,
      note: null,
      out: false,
    });
    if (id === 3 && frame >= 2) {
      const a = action(s, p);
      if (a?.[0] !== "Transmit") throw Error(title);
      a[1]();
      for (let j = 2; j < frame; j++) resolve(s, 0.05);
    }
    if (id === 8 && frame >= 9) {
      action(s, p)[1]();
      p.note = "Escaped through the east gate";
    }
    s.players = [p];
    if (id === 12 || id === 13) {
      const actor = id === 12 ? h : runner;
      Object.assign(actor, {
        x,
        z: 16.8,
        yaw: 0,
        light: id === 13,
        motion: "Idle",
      });
      s.players.push(actor);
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
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.15", 24, 26);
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
