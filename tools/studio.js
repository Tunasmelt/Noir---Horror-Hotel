// Development-only turntable. Render in the Vite client so it uses the game controllers.
import * as T from "three";
import { hands } from "../src/engine/hands.js";
import { actor } from "../src/engine/actors.js";
import { disposeScene } from "../src/engine/dispose.js";
export async function studio() {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 560;
  const ctx = canvas.getContext("2d");
  const background = new Image();
  background.src = "/hall.jpg";
  await background.decode();
  const render = () =>
    new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
  const r = render(),
    h = render();
  r.setSize(364, 428);
  h.setSize(550, 380);
  return async (role, index) => {
    const s = new T.Scene(),
      cam = new T.OrthographicCamera(-0.206, 0.206, 0.242, -0.242, 0.01, 10);
    const a = await actor(role, false);
    s.add(a.scene);
    for (const [x, y, z, c, k] of [
      [3, 4, 5, 0xffdfbd, 2.15],
      [-4, 3, -3, 0xffbb73, 3.7],
      [-3, 1, 3, 0xb1cdff, 0.86],
    ]) {
      const l = new T.DirectionalLight(c, k);
      l.position.set(x, y, z);
      s.add(l);
    }
    const draw = hands(h);
    const pose = {
      light: { on: true, raised: 1, press: 0, x: 0, y: 0 },
      sway: 0,
      bob: 0,
      arc: 0,
      cover: 0,
      run: 0,
    };
    const p = { role };
    h.info.reset();
    for (let i = 0; i < 250 && h.info.render.calls === 0; i++) {
      draw(p, 0, 0, false, pose);
      await new Promise((res) => setTimeout(res, 33));
    }
    if (!h.info.render.calls) throw Error("hands missing");
    const font = (
      text,
      x,
      y,
      style = "bold 13px sans-serif",
      color = "#e7b476",
    ) => {
      ctx.font = style;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    };
    return (frame, count) => {
      const t = frame / count,
        u = t * 3;
      a.scene.rotation.y = -0.43 + 0.78 * t;
      const look = new T.Vector3(
        Math.sin(u * 2.7) * 0.78,
        1.68 + 0.1 * Math.cos(u * 3),
        2.1,
      );
      a.play("Idle", 3 / count, undefined, look);
      const head = a.scene
        .getObjectByName("Head")
        .getWorldPosition(new T.Vector3());
      cam.position.set(head.x, head.y - 0.02, 4);
      r.render(s, cam);
      pose.sway = 0.6 * Math.sin(u * 6);
      pose.bob = Math.sin(u * 12) * 0.55;
      pose.light.press =
        Math.sin(Math.PI * T.MathUtils.clamp((u - 0.48) / 0.31, 0, 1)) ** 2;
      pose.light.raised = T.MathUtils.smoothstep(u, 0.5, 0.91);
      pose.light.on = u > 0.58;
      p.gesture =
        u > 1.54 && u < 2.02
          ? { kind: "push", remaining: 2.02 - u }
          : undefined;
      h.clear();
      draw(p, u, 3 / count, false, pose);
      ctx.fillStyle = "#151316";
      ctx.fillRect(0, 0, 1000, 560);
      ctx.drawImage(background, 0, 0, 1000, 560);
      ctx.fillStyle = "rgba(15,12,13,.86)";
      ctx.fillRect(0, 0, 1000, 560);
      font("NOIR", 35, 51, "36px Georgia", "#fff0d9");
      font("T H E   H O L L O W   H O T E L", 168, 48);
      font("C A S T      /      0" + (index + 1) + "    —    0 6", 773, 48);
      ctx.fillStyle = "#b28554";
      ctx.fillRect(36, 72, 928, 1);
      const g = ctx.createRadialGradient(220, 270, 0, 220, 270, 300);
      g.addColorStop(0, "#61554e");
      g.addColorStop(1, "#19171c");
      ctx.fillStyle = g;
      ctx.fillRect(36, 96, 364, 428);
      ctx.drawImage(r.domElement, 36, 96);
      ctx.drawImage(background, 414, 144, 550, 380);
      ctx.fillStyle = "rgba(16,14,18,.50)";
      ctx.fillRect(414, 144, 550, 380);
      ctx.drawImage(h.domElement, 414, 144);
      font(role, 419, 128, "32px Georgia", "#fff0d9");
      font("FIRST PERSON", 839, 124);
      ctx.fillStyle = "#e7b476";
      ctx.fillRect(36, 532, (928 * (index + t)) / 6, 2);
      if (frame === count - 1) {
        disposeScene(s);
        draw.dispose();
      }
      return canvas.toDataURL("image/jpeg", 0.93).split(",")[1];
    };
  };
}
