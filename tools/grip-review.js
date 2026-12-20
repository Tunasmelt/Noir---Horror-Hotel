import { clearance } from "../src/engine/handling.js";
import { inspection } from "../src/engine/inspection.js";
import * as T from "three";
import { start, action, resolve } from "../shared/match.js";
import { aimPoint } from "../shared/props.js";
import { hotel } from "../src/engine/hotel.js";
import { hands } from "../src/engine/hands.js";
import { setContact } from "../src/engine/grip.js";
export async function review(feeds = false) {
  const r = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(75, 16 / 9, 0.05, 55);
  const lite = location.search.includes("lite");
  const ready = new Promise(
    (resolve) => (T.DefaultLoadingManager.onLoad = resolve),
  );
  const update = hotel(scene, cam, r, lite),
    draw = hands(r, console.error, lite);
  await ready;
  await draw.equip("Detective");
  const page = document.createElement("canvas"),
    ctx = page.getContext("2d");
  const shots = [
    ["Reception", 0, -3.83, 0, -0.18, null],
    ["Brass latch", -3, 5, 2.11, -0.38, "Open door"],
    ["Guest record", -11, 3.47, 0, -0.29, "Collect record"],
    ["Spare battery", 2.24, -0.04, -Math.PI / 2, -0.34, "Take battery"],
    ["Room 101", -11.1, -6.4, 0, -0.25, null],
    ["Kitchen", 10.97, 3.93, 0, -0.38, null],
    ["Security", 10.5, -5.95, 0, -0.16, null],
    ["Basement", -41.25, -1.86, 0.38, -0.19, null],
    ["Courtyard", 3.15, 12.24, -2.64, -0.12, null],
    ["Roof", 41.5, -1.7, 0, -0.18, null],
    ["Gallery", 0, 7.1, 0, -0.08, null],
    ["Room 101 · Lark", -8.5, -3.95, 1.65, -0.22, null],
    ["Room 102 · Finch", -8.5, 6.05, 1.65, -0.22, null],
    ["Fountain", -0.5, 11.28, 3.25, -0.135, null],
    ["Main power", -40, -1.42, 0, -0.13, null],
    ["Transmitter", 40, -1.75, 0, -0.134, null],
  ];
  return (i) => {
    const study = i >= 1300 ? Math.floor((i - 1300) / 100) : -1;
    const frame = (i - 1300) % 100;
    const shot = [
      ["Finch   /   Guest drawer", -11.46, 3.84, 0, -0.54, "Search drawers"],
      [
        "Kitchen   /   Cupboard",
        11.1,
        7.71,
        -Math.PI / 2,
        -0.5,
        "Open cupboard",
      ],
      ["Finch   /   Wardrobe", -5.47, 2.69, 0, -0.24, "Search wardrobe"],
    ][study];
    if (shot) i = 40;
    const desk = i >= 1200,
      tick = i - 1200;
    if (desk) i = 0;
    const held = i >= 800;
    const index = held ? (i - 800) % 200 : 0;
    const phase = index % 80;
    const offset = Math.max(0, phase - 67);
    if (held)
      i = (i >= 1000 ? 200 : 0) + (index < 80 ? 80 : 140) + Math.min(39, phase);
    const tour = i >= 600;
    const u = tour ? ((i - 600) % 24) / 23 - 0.5 : 0;
    if (tour)
      i = [460, 470, 480, 410, 420, 500, 490, 510][Math.floor((i - 600) / 24)];
    const mobile = i >= 200 && i < 400;
    if (i >= 400) i -= 200;
    if (mobile) i -= 200;
    const W = mobile ? 393 : 960,
      H = mobile ? 820 : 540;
    if (page.width !== W || page.height !== H) {
      page.width = W;
      page.height = H;
      r.setSize(W, H);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
    }
    const id =
      i < 40
        ? 0
        : i < 80
          ? 1
          : i < 140
            ? 2
            : i < 200
              ? 3
              : 4 + Math.floor((i - 200) / 10);
    const [title, x, z, yaw, pitch, expected] =
      shot ??
      (desk
        ? ["Reception bell", 0.606, -5.18, 0, -0.25, "Ring desk bell"]
        : shots[id]);
    const s = start([0, 1]),
      p = s.players[1];
    s.time = 889;
    Object.assign(p, { x, z, yaw, light: true, battery: 32 });
    if (study === 2) p.hunter = true;
    cam.position.set(
      x,
      feeds ? 2.3 : 1.62,
      z - (id === 0 ? (0.91 * i) / 40 : 0),
    );
    cam.rotation.set(
      pitch - (feeds ? 0.22 : 0) + 0.036 * u,
      yaw - 0.243 * u,
      0,
      "YXZ",
    );
    const time = shot
      ? (frame - 6) / 34
      : desk
        ? (tick - 12) / 65
        : (i - [0, 40, 80, 140][id]) / (id === 1 ? 42 : 58) - 0.084;
    if (expected && time >= 0) {
      const a = action(s, p);
      if (a?.[0] !== expected) throw Error(title + ": " + a?.[0]);
      a[1]();
      if (study === 1 && frame >= 37) {
        resolve(s, 0.9);
        const wind = action(s, p);
        if (wind?.[0] !== "Wind timer") throw Error("timer inaccessible");
        wind[1]();
        const elapsed =
          frame >= 56 ? 4.2 + (frame - 56) / 20 : (frame - 37) / 34;
        for (let t = 0; t < elapsed; t += 0.02)
          resolve(s, Math.min(0.02, elapsed - t));
      } else resolve(s, time);
    }
    let item;
    if (held && phase >= 38 && phase < 80) {
      const examine = inspection();
      if (offset) {
        p.gesture.remaining = 0.238;
        examine.step(s, p, true, 0.3);
        item = examine.step(s, p, false, offset * 0.019);
      } else item = examine.step(s, p, true, (phase - 37) / 32);
      if (item) {
        item.spin = 0.4 * Math.sin((phase - 42) * 0.226);
        item.tip = 0.098 * Math.sin((phase - 42) * 0.28);
        p.gesture = item.gesture;
      }
    }
    const light = {
      on: true,
      power: desk ? 13 : id === 1 ? 9 : 36,
      raised: 1,
      press: 0,
      x: 0,
      y: 0,
    };
    if (location.search.includes("dark")) {
      s.dark = 20;
      light.on = false;
      light.raised = 0;
    }
    const tuck = clearance(s, p, cam.rotation.y, cam.rotation.x);
    light.power *= 1 - 0.89 * tuck;
    light.y -= 0.068 * tuck;
    const { object } = update(s, p, i / 20 + u, light);
    r.render(scene, cam);
    if (feeds) {
      const buffer = document.createElement("canvas");
      buffer.width = 384;
      buffer.height = 216;
      const c = buffer.getContext("2d");
      c.filter = "grayscale(1) brightness(1.43) contrast(1.22)";
      c.drawImage(r.domElement, 0, 0, 384, 216);
      c.filter = "none";
      for (let j = 0; j < 216; j += 3) {
        c.fillStyle = "rgba(0,0,0,.33)";
        c.fillRect(0, j, 384, 1);
      }
      c.fillStyle = "#fcfcfc";
      c.font = "bold 19px monospace";
      c.fillText("REC  /  " + title.toUpperCase(), 14, 28);
      c.strokeStyle = "#ddd";
      c.lineWidth = 2;
      c.strokeRect(5, 5, 374, 206);
      return buffer.toDataURL("image/jpeg", 0.9).split(",")[1];
    }
    const pose = {
      tuck,
      inspection: item,
      light,
      arc: 0,
      bob: 0,
      sway: 0,
      cover: 0,
      run: 0,
    };
    setContact(p, pose, cam, aimPoint(s, p), object);
    draw(p, i / 20 + u, 0.05, s.dark > 0, pose);
    ctx.drawImage(r.domElement, 0, 0);
    const grad = ctx.createLinearGradient(0, 0, 0, 104);
    grad.addColorStop(0, "#0c0806ec");
    grad.addColorStop(1, "#0c080600");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 105);
    ctx.fillStyle = "#e9bd81";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("N O I R     /    THE HOLLOW HOTEL     0.9.7", 22, 26);
    ctx.font = "28px Georgia";
    ctx.fillStyle = "#fff4dc";
    ctx.fillText(title, 21, 61);
    if (shot) {
      ctx.font = "bold 12px sans-serif";
      ctx.fillStyle = "#e9bd81";
      ctx.fillText(
        study === 1 && frame >= 37
          ? frame >= 56
            ? "4 SEC LATER  /  RING"
            : "WIND TIMER"
          : expected.toUpperCase(),
        788,
        26,
      );
    } else if (!mobile && id > 0 && id < 4) {
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(
        held
          ? "HOLD TO INSPECT     /     RELEASE TO STOW"
          : "CONTACT STUDY     /     SLOW MOTION",
        665,
        27,
      );
    }
    if (desk) {
      const active = !!s.bell;
      ctx.fillStyle = "#160e09cf";
      ctx.fillRect(W / 2 - 116, H - 64, 232, 38);
      ctx.textAlign = "center";
      ctx.fillStyle = "#f6d694";
      ctx.font = "19px Georgia";
      ctx.fillText(
        active ? "♪ Reception bell" : "E  ·  Ring desk bell",
        W / 2,
        H - 39,
      );
      ctx.textAlign = "left";
    }
    return page.toDataURL("image/jpeg", 0.95).split(",")[1];
  };
}
