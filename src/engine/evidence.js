import * as T from "three";
// A readable, warm silhouette stays visible when the mains go out.
export function dossier(k, index) {
  const group = new T.Group();
  const card = k.paint(
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#ffdb83");
      g.addColorStop(0.33, "#e9b45b");
      g.addColorStop(1, "#ad612f");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 3200; i++) {
        ctx.fillStyle = i % 2 ? "#fff6bf24" : "#4225151e";
        ctx.fillRect((i * 71) % w, (i * i * 29 + i * 7) % h, 2, 1.4);
      }
      ctx.fillStyle = "#62361c";
      ctx.fillRect(14, 0, 5, h);
      ctx.strokeStyle = "#694022";
      ctx.lineWidth = 2;
      ctx.strokeRect(33, 22, w - 52, h - 46);
      ctx.fillStyle = "#edd6a0";
      ctx.fillRect(58, 98, w - 105, 186);
      ctx.fillStyle = "#38291f";
      ctx.textAlign = "center";
      ctx.font = "bold 32px Georgia";
      ctx.fillText("HOLLOW HOTEL", w / 2, 150);
      ctx.fillRect(83, 169, w - 166, 2);
      ctx.font = "22px monospace";
      ctx.fillText("GUEST RECORD", w / 2, 212);
      ctx.font = "18px monospace";
      ctx.fillText("ARCHIVE  /  0" + (index + 1), w / 2, 251);
      ctx.save();
      ctx.translate(282, 414);
      ctx.rotate(-0.17);
      ctx.strokeStyle = ctx.fillStyle = "#7f231b";
      ctx.lineWidth = 4;
      ctx.strokeRect(-104, -34, 208, 68);
      ctx.font = "bold 28px monospace";
      ctx.fillText("RESTRICTED", 0, 10);
      ctx.restore();
      ctx.fillStyle = "#593718";
      ctx.fillRect(69, h - 88, w - 126, 2);
      ctx.fillRect(69, h - 61, w - 126, 2);
    },
    448,
    560,
  );
  const part = (w, h, d, color, x, y, z) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), k.lit(color));
    m.position.set(x, y, z);
    group.add(m);
  };
  part(0.45, 0.55, 0.05, 0xa96531, 0, 0.28, 0);
  part(0.445, 0.534, 0.04, 0xe9dbb7, 0.006, 0.28, 0.009);
  part(0.154, 0.055, 0.012, 0xeeb454, 0.136, 0.568, -0.02);
  const front = new T.Mesh(
    new T.PlaneGeometry(0.454, 0.56),
    new T.MeshBasicMaterial({ map: card }),
  );
  front.position.set(0, 0.28, 0.031);
  group.add(front);
  return group;
}
