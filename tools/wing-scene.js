import { createScene } from "../src/engine/scene.js";
import { start } from "../shared/match.js";
import { blocked, place } from "../shared/world.js";
import { views } from "../src/views.js";
import { northRooms } from "../shared/north.js";
import { liteMode } from "../src/engine/quality.js";
export async function prepare() {
  const s = start([0, 1]),
    p = s.players[1];
  s.players = [p];
  s.time = 890;
  let err,
    clock = 0;
  performance.now = () => clock;
  const canvas = document.createElement("canvas"),
    out = document.createElement("canvas"),
    ctx = out.getContext("2d");
  out.width = 960;
  out.height = 540;
  const game = createScene(canvas, false, (e) => (err = e));
  const draw = () => {
    clock += 50;
    game.render(s, p, p.yaw, p.pitch);
    if (err) throw err;
  };
  draw();
  await new Promise((r) => setTimeout(r, 1500));
  const shots = northRooms.map((n) => views.find(([v]) => v === n));
  shots.push(
    ["From 101", -8, -7.46, 0, -0.09],
    ["From Security", 6.5, -7.58, 0, -0.09],
    ["Connecting suite", -10, -19.5, -Math.PI / 2, -0.07],
    ["East end", 10, -12, -Math.PI / 2, -0.07],
    ["Clock", 1.43, -13.45, 2.68, -0.07],
    ["Piano", 3.34, -14.85, -0.54, -0.18],
    ["West end", -10.23, -12, Math.PI / 2, -0.06],
  );
  return (index) => {
    const id = Math.floor(index / 100),
      frame = index % 100;
    let [title, x, z, yaw, pitch] = shots[id];
    const t = frame / 30;
    if (frame && id === 5) {
      z -= 4.37 * t;
    } else if (frame && id === 6) {
      title = "Back to Security";
      z = -12 + 4.47 * t;
      yaw = Math.PI;
    } else if (frame) {
      yaw += (t - 0.5) * 0.59;
      x -= id === 2 ? 0.27 * t : t * Math.sin(yaw) * 1.35;
      z -= id === 2 ? t * 1.44 : t * Math.cos(yaw) * 1.35;
    }
    if (blocked(s, x, z)) throw Error("Camera obstruction " + index);
    Object.assign(p, {
      x,
      z,
      yaw,
      pitch,
      light: true,
      motion: frame ? "Walk" : "Idle",
      stride: t * ([5, 6].includes(id) ? 3.12 : 1.05),
    });
    draw();
    ctx.drawImage(canvas, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, 95);
    g.addColorStop(0, "#070606f5");
    g.addColorStop(1, "#07060600");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 95);
    ctx.fillStyle = "#e9c58f";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.10", 24, 26);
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
