import { start } from "../shared/match.js";
import { reactions } from "../shared/traces.js";
import { createScene } from "../src/engine/scene.js";
export async function prepare() {
  const canvas = document.createElement("canvas");
  const out = document.createElement("canvas");
  out.width = 960;
  out.height = 540;
  const ctx = out.getContext("2d");
  let err,
    t = 0;
  performance.now = () => t;
  const game = createScene(canvas, true, (e) => {
    err = e;
    console.error(e);
  });
  const s = start([0, 1, 2]),
    [, p, q] = s.players;
  s.players = [p, q];
  s.time = 889;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  Object.assign(p, { x: 0, z: 6.7, yaw: 0 });
  Object.assign(q, {
    x: 0.2,
    z: -2.2,
    yaw: Math.PI,
    motion: "Idle",
    pitch: -0.23,
    direction: 0,
  });
  game.render(s, p, 0, -1.51);
  await pause(2500);
  return async function shot(i) {
    const n = i % 100,
      kind = Math.floor(i / 100);
    Object.assign(p, {
      x: 0,
      z: 7.2,
      yaw: 0,
      motion: "Idle",
      stride: 0,
      boost: 0,
      low: false,
      direction: Math.PI,
      light: true,
    });
    let pitch = -1.495;
    let title = "Looking down",
      tag = "FIRST PERSON";
    if (kind === 0) {
      if (n > 3 && n < 39) {
        p.motion = "Walk";
        p.stride = (n - 3) * 0.123;
        p.z -= 0.76 * p.stride;
      } else if (n >= 39) {
        p.z -= 3.36;
        p.low = true;
        p.motion = "Crouch";
        title = "Crouch";
      }
    } else if (kind === 1) {
      title = "A trail on the runner";
      tag = "CHASE  /  SPRINT";
      p.motion = "Sprint";
      p.stride = n * 0.0693;
      p.boost = 1;
      p.z = 5.81 - n * 0.088;
      pitch = -1.37;
      reactions(s, 0.016);
    } else if (kind === 2) {
      p.z = 7.45;
      pitch = -0.242;
      title = "The other investigator";
      tag = "OBSERVER  /  TURN";
      p.light = false;
      q.z = 4.96;
      q.x = 0.15;
      q.motion = "Idle";
      q.yaw = Math.PI + 1.49 * (1 - Math.min(1, Math.max(0, (n - 7) / 11)));
      q.pitch = -0.61 + 0.65 * Math.min(1, n / 27);
      q.light = n > 12;
    } else if (kind === 3) {
      title = "Crossing the gallery";
      tag = "OBSERVER  /  SPRINT";
      pitch = -0.26;
      p.z = 6.6;
      p.light = false;
      Object.assign(q, {
        z: -1.34 + n * 0.142,
        x: -0.18,
        motion: "Sprint",
        stride: (n * 0.142) / 1.27,
        boost: 1,
        direction: 0,
        yaw: Math.PI,
        light: true,
        pitch: -0.4,
      });
      if (n === 0) delete s.scuffs;
      reactions(s, 0.025);
    } else if (kind === 5 || kind === 6 || kind === 8) {
      const hall = kind === 5,
        roof = kind === 8;
      title = hall
        ? "Left luggage"
        : roof
          ? "Rooftop supply"
          : "Basement supply";
      tag = hall ? "GALLERY  /  LUGGAGE" : "SERVICE CHEST  /  BATTERY";
      const pan = Math.sin(Math.min(1, n / 25) * Math.PI * 0.5);
      p.x = (hall ? -3.09 : roof ? 42.6 : -42.57) + 0.82 - 0.52 * pan;
      p.z = (hall ? 1.72 : -4.55) + 1.94 - 0.57 * pan;
      p.yaw = Math.atan2(0.82 - 0.52 * pan, 1.94 - 0.57 * pan);
      pitch = -0.476 - 0.159 * pan;
      q.light = false;
      q.z = -2.2;
    } else if (kind === 7) {
      title = "Searching the gallery";
      tag = "OBSERVER  /  FLASHLIGHT";
      p.z = 5.55;
      p.x = -1.12;
      p.light = false;
      p.yaw = 0.088;
      pitch = -0.236;
      Object.assign(q, {
        x: -0.05,
        z: 2.35,
        yaw: 1.13 + 1.15 * Math.sin((Math.min(n, 38) / 38) * Math.PI * 0.5),
        pitch: -0.39 + 0.33 * Math.sin(n / 10),
        light: n > 3,
        motion: "Idle",
        boost: 0,
      });
    } else {
      title = "Brass service tags";
      tag = "RECEPTION  /  LANDING";
      pitch = -0.65;
      p.x = -0.89;
      p.z = -4.95;
      s.rattles = { 0: { age: n / 24, seq: 1 } };
    }
    for (let j = 0; j < (n === 0 ? 3 : 1); j++) {
      t += kind === 1 ? 16 : kind === 3 ? 25 : 50;
      game.render(s, p, p.yaw, pitch);
    }
    if (err) throw err;
    ctx.drawImage(canvas, 0, 0, 960, 540);
    const g = ctx.createLinearGradient(0, 0, 0, 98);
    g.addColorStop(0, "#0c0706e8");
    g.addColorStop(1, "#0c070600");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 98);
    ctx.fillStyle = "#edc68b";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.9.7", 24, 25);
    ctx.textAlign = "right";
    ctx.fillText(tag, 936, 25);
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff4dc";
    ctx.font = "28px Georgia";
    ctx.fillText(title, 23, 59);
    return out.toDataURL("image/jpeg", 0.95).split(",")[1];
  };
}
