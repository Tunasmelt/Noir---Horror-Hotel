// A fixed-timestep comparison reel, produced with the live WebGL controllers.
import { cameraRig } from "./camera.js";
import { cameraRig as portraitRig } from "./portrait.js";
import { ease } from "../shared/props.js";
import { strideLength } from "../shared/gait.js";
export async function reel() {
  const render = await cameraRig(false, 960),
    portrait = await portraitRig(false);
  const page = document.createElement("canvas");
  page.width = 960;
  page.height = 540;
  const ctx = page.getContext("2d");
  function write(s, x, y, font, color = "#f1c07b") {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(s, x, y);
  }
  async function image(data, x, y, w, h) {
    const img = new Image();
    img.src = "data:image/jpeg;base64," + data;
    await img.decode();
    ctx.drawImage(img, x, y, w, h);
  }
  return async (i) => {
    const t = i / 20;
    let title, subtitle;
    if (t < 10) {
      let opts = { first: true };
      if (t < 5) {
        const depth = 1.2 + 5 * Math.min(1, t / 3);
        title = t < 3 ? "The Silencer" : "Blackout";
        subtitle = "GALLERY CORRIDOR";
        const lift = ease(3.45, 3.88, t);
        Object.assign(opts, {
          cast: true,
          time: t,
          mode: t < 3 ? "Walk" : "Idle",
          depth,
          stride: (depth - 1.2) / strideLength.Walk,
          dark: t >= 3,
          beam: t >= 3.45,
          lift,
          click: Math.sin(Math.PI * ease(3.45, 3.84, t)) ** 2,
        });
      } else if (t < 7.5) {
        title = "Door latch";
        subtitle = "ROOM 102";
        Object.assign(opts, {
          view: 10,
          interaction: "door",
          time: Math.max(0, (t - 5.46) * 0.58),
        });
      } else {
        title = "Evidence pickup";
        subtitle = "ROOM 102";
        Object.assign(opts, {
          interaction: "file",
          time: Math.max(0, (t - 8) * 0.6),
        });
      }
      await image(render(opts), 0, 0, 960, 540);
      const grad = ctx.createLinearGradient(0, 0, 0, 135);
      grad.addColorStop(0, "#09090cec");
      grad.addColorStop(1, "#09090c00");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 960, 135);
      write(subtitle, 30, 33, "bold 13px sans-serif");
      write(title, 29, 71, "32px Georgia", "#fff1dc");
      if (t >= 5) write("SLOW MOTION", 805, 64, "bold 12px sans-serif");
    } else {
      const expression =
        t < 10.8 ? "Idle" : t < 12 ? "Alarm" : t < 13.3 ? "Wince" : "Exhale";
      ctx.fillStyle = "#121015";
      ctx.fillRect(0, 0, 960, 540);
      await image(
        await portrait({ role: "Detective", expression, ticks: 1 }),
        0,
        30,
        480,
        480,
      );
      write(
        "F A C I A L    A N I M A T I O N",
        528,
        195,
        "bold 14px sans-serif",
      );
      write(expression, 526, 275, "56px Georgia", "#fff1dc");
      write("The Detective", 530, 322, "italic 26px Georgia", "#d7c4b1");
    }
    write("NOIR     /     0.7", 805, 33, "bold 16px Georgia", "#ffe8c6");
    ctx.fillStyle = "#d89e58";
    ctx.fillRect(0, 536, ((i + 1) * 960) / 300, 4);
    return page.toDataURL("image/jpeg", 0.96).split(",")[1];
  };
}
