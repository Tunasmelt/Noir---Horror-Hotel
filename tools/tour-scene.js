import { views } from "../src/views.js";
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
  if (!(await game.prepare(s, p)))
    throw err || Error("Missing hand or actor rig");
  draw();
  for (let j = 0; j < 100 && actors.size < 2 && !err; j++)
    await new Promise((r) => setTimeout(r, 100));
  if (err || actors.size < 2) throw err || Error("missing actors");
  s.players = [p];
  await new Promise((r) => setTimeout(r, 650));
  const shots = [
    "Reception",
    "Gallery corridor",
    "Room 102",
    "Room 101",
    "North Arcade",
    "Room 103",
    "Room 104",
    "Winter Salon",
    "Laundry",
    "Linen passage",
    "Security",
    "Kitchen",
    "Basement",
    "Boiler room",
    "Workshop",
    "Rooftop",
    "Courtyard",
    "West exit",
    "East exit",
    "Kitchen passage",
    "Security passage",
  ].map(
    (name) =>
      ({
        "Kitchen passage": ["Kitchen toward Security", 7.5, 3.53, 0, 0.035],
        "Security passage": [
          "Security toward Kitchen",
          7.5,
          -3.53,
          Math.PI,
          0.035,
        ],
        "Gallery corridor": [name, 0, -1.02, Math.PI, 0.03],
        Basement: [name, -40, 2.71, 0, -0.09],
        "Boiler room": [name, -44.97, -7.31, -0.39, -0.17],
        Workshop: [name, -35.09, -7.28, 0.4, -0.19],
        "West exit": ["West gate   /   Silencer", -4, 12.61, Math.PI, -0.12],
        "East exit": ["East gate   /   Investigator", 4, 12.61, Math.PI, -0.12],
      })[name] || views.find((v) => v[0] === name),
  );
  let last = -1;
  return (index) => {
    const id = Math.floor(index / 100),
      frame = index % 100;
    let [title, x, z, yaw, pitch] = shots[id];
    yaw += (frame - 8) * 0.016;
    s.found = id >= 15 ? [0, 1, 2] : [];
    s.sent = id >= 16;
    s.gateAge = 1.35;
    Object.assign(p, { x, z, yaw, pitch, light: true, motion: "Idle" });
    s.players = [p];
    if (id === 17 || id === 18) {
      const actor = id === 17 ? h : runner;
      Object.assign(actor, {
        x,
        z: 16.8,
        yaw: 0,
        light: id === 18,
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
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.16", 24, 26);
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
