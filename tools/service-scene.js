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
    ["Security   /   Night watch", 10.99, -5.74, -0.05, -0.02],
    ["Linen camera", 11.46, -5.32, -Math.PI / 2, -0.33],
    ["Kitchen   /   Service", 6.23, 3.52, -1.92, -0.14],
    ["Extractor", 11.15, 4.34, -1.82, -0.31],
    ["Arcade   /   Staff entrance", 11.4, -12, -Math.PI / 2, -0.04],
    ["Linen passage", 15.36, -11.77, 0, -0.03],
    ["Laundry", 9.49, -14.91, -0.81, -0.15],
    ["Spin cycle", 11.04, -16.67, -Math.PI / 2, -0.31],
    ["Power cut", 11.04, -16.67, -Math.PI / 2, -0.31],
    ["East return", 15.46, -19.47, Math.PI / 2, -0.06],
    ["Linen CCTV", 11.46, -5.32, -Math.PI / 2, -0.33],
    ["Linen   /   Escape", 15.36, -20.91, Math.PI, -0.04],
    ["Kitchen   /   Ventilation", 10.4, 3.68, -1.99, -0.13],
  ];
  let last = -1;
  return (index) => {
    const id = Math.floor(index / 100),
      frame = index % 100;
    let [title, x, z, yaw, pitch] = shots[id];
    if ([0, 2, 4, 6, 9, 12].includes(id)) yaw += (frame - 9) * 0.029;
    if (id === 5) z -= 0.27 * frame;
    if (id === 4) x += 0.18 * frame;
    s.dark = id === 8 ? 10 : 0;
    delete s.spin;
    delete s.hood;
    s.players = [p];
    Object.assign(p, {
      x,
      z,
      yaw,
      pitch,
      light: id !== 8 || frame > 6,
      motion: "Idle",
      hidden: null,
      gesture: null,
      cover: null,
      note: null,
      camera: false,
    });
    if (([1, 3, 7, 8].includes(id) && frame >= 3) || id === 10) {
      const a = action(s, p);
      if (!a) throw Error("missing action " + title);
      a[1]();
      for (let j = 3; j < (id === 10 ? 20 : frame); j++) resolve(s, 0.05);
    }
    if (p.camera) {
      s.players = [p, runner];
      Object.assign(runner, {
        x: 15.3,
        z: -19 + Math.max(0, frame - 14) * 0.22,
        yaw: Math.PI,
        motion: "Sprint",
        stride: frame * 0.091,
        light: true,
        pitch: -0.22,
      });
      title = "CAM 03   /   Linen";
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
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.13", 24, 26);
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
