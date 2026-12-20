import * as T from "three";
import {
  callPoint,
  controls,
  travel,
  leverPosition,
} from "../../shared/stations.js";
import { lifts } from "../../shared/world.js";

// All offsets are measured from the face that the fingertip touches.
export function stations(k, layer) {
  const updates = [],
    { box, mat, orb, label, mount } = k;
  const enamel = new T.MeshStandardMaterial({
    color: 0x773328,
    roughness: 0.36,
    metalness: 0.21,
  });
  const green = 0x77edb8,
    red = 0xf66946,
    amber = 0xf4b462;
  function push(id, p, text) {
    const { x, y, z, dir = 1 } = p,
      a = dir === 1 ? 0 : Math.PI,
      lift = id.startsWith("lift");
    const w = lift ? 0.285 : 0.458;
    box("iron", x, y, z - 0.119 * dir, w, 0.216, 0.151);
    box("brass", x, y, z - 0.058 * dir, w - 0.014, 0.18, 0.031);
    box(0x201e22, x, y, z - 0.04 * dir, w - 0.036, 0.154, 0.014);
    for (const side of [-1, 1])
      for (const h of [-1, 1])
        orb(
          "brass",
          x + side * (w / 2 - 0.031),
          y + 0.061 * h,
          z - 0.029 * dir,
          0.013,
          0.013,
          0.008,
        );
    const cap = new T.Mesh(
      new T.CylinderGeometry(0.059, 0.059, 0.039, 24),
      new T.MeshStandardMaterial({
        color: 0xc6a374,
        emissive: 0x342213,
        metalness: 0.44,
        roughness: 0.38,
      }),
    );
    cap.name = id + " contact";
    cap.rotation.x = Math.PI * 0.5;
    cap.castShadow = true;
    mount(cap, x, y, z - dir * 0.0195);
    const rim = new T.Mesh(new T.TorusGeometry(0.066, 0.007, 6, 24), mat.brass);
    mount(rim, x, y, z - 0.026 * dir);
    const glow = k.lit(amber);
    orb(glow, x + 0.098 * dir, y, z - 0.03 * dir, 0.026, 0.026, 0.02);
    if (lift) {
      box("iron", x, y + 0.164, z - 0.105 * dir, w, 0.132, 0.129);
      label(text, x, y + 0.161, z - 0.034 * dir, 0.256, 0.084, a);
    } else label(text, x - 0.128 * dir, y, z - 0.031 * dir, 0.109, 0.066, a);
    updates.push((s) => {
      const owner = s.players.find((q) => q.gesture?.station === id);
      const g = owner?.gesture;
      cap.position.z = z - dir * (0.0195 + 0.019 * travel(g));
      const on =
        id === "radio"
          ? s.sent
          : id === "cctv"
            ? s.players.some((q) => q.camera)
            : g?.committed;
      glow.color.set(id === "cctv" && s.dark ? red : on ? green : amber);
      cap.material.emissive.set(on ? 0x306749 : g ? 0x704018 : 0x27170e);
    });
  }
  lifts.forEach((l, i) => {
    if ((Math.abs(l.x) < 25 ? "main" : l.x < 0 ? "basement" : "roof") === layer)
      push("lift" + i, callPoint(l), "CALL");
  });
  if (layer === "main") {
    box("iron", 2.5, 3.18, 9.52, 0.058, 0.66, 0.058);
    box("iron", 2.5, 2.86, 9.52, 0.254, 0.197, 0.373, 0.235);
    orb(0x0a1216, 2.46, 2.86, 9.319, 0.15, 0.15, 0.134);
    orb(k.fixture(0xed5142), 2.555, 2.918, 9.309, 0.025, 0.025, 0.025);
    push("cctv", controls.cctv, "CAM 1");
    box("iron", 10.84, 1.08, -7.84, 0.53, 0.052, 0.46);
    // Brass station numbers under each key pigeonhole.
    for (let j = -5; j <= 5; j++)
      label(String(106 + j), j * 0.252, 0.891, -9.41, 0.107, 0.041);
    label("OPERATOR", 1.285, 1.254, -6.311, 0.166, 0.043, -0.18);
  }
  if (layer === "roof") {
    push("radio", controls.radio, "SEND");
    const ready = label(
      "TRANSMIT",
      40,
      1.739,
      -4.566,
      1.33,
      0.341,
      0,
      "#12476b",
      "#bdf0ff",
    );
    const sent = label(
      "SIGNAL SENT",
      40,
      1.739,
      -4.565,
      1.33,
      0.341,
      0,
      "#123d38",
      "#a5ffdd",
    );
    const tracks = [];
    for (let i = 0; i < 3; i++) {
      const bulb = k.lit(amber);
      box(bulb, 39.9 + i * 0.1, 1.414, -4.548, 0.083, 0.027, 0.012);
      tracks.push(bulb);
    }
    updates.push((s) => {
      ready.visible = !s.sent;
      sent.visible = !!s.sent;
      for (let i = 0; i < 3; i++)
        tracks[i].color.set(
          s.sent ? green : s.found.length > i ? amber : 0x173148,
        );
    });
  }
  if (layer === "basement") {
    const { x, y, z } = controls.breaker;
    box("brass", x, y, -3.784, 0.395, 0.48, 0.115);
    box(0x211c1d, x, y, -3.721, 0.342, 0.432, 0.025);
    for (const j of [-1, 1]) {
      box("iron", x + 0.091 * j, y, -3.701, 0.037, 0.37, 0.03);
      label(
        j === 1 ? "ON" : "OFF",
        x + 0.251,
        y + 0.118 * j,
        -3.743,
        0.102,
        0.072,
      );
    }
    const lamp = k.lit(red);
    orb(lamp, x - 0.25, y, -3.744, 0.072, 0.072, 0.052);
    const dial = k.paint((c, w, h) => {
      c.translate(w / 2, h / 2);
      c.fillStyle = "#edd6a9";
      c.fillRect(-w / 2, -h / 2, w, h);
      c.textAlign = "center";
      c.font = "bold 31px Georgia";
      for (let j = -12; j <= 12; j++) {
        c.save();
        c.rotate(0.108 * j);
        c.fillStyle = j < -6 ? "#8e3526" : "#251a10";
        c.fillRect(-3, -228, j % 4 ? 3 : 7, j % 4 ? 19 : 36);
        if (!(j % 4)) c.fillText(String(120 + 10 * j), 0, -154);
        c.restore();
      }
      c.fillStyle = "#624023";
      c.font = "bold 52px Georgia";
      c.fillText("VOLTS", 0, 101);
      c.font = "bold 22px Georgia";
      c.fillText("HOLLOW   •   SERVICE", 0, 145);
    });
    const meter = new T.Mesh(
      new T.CircleGeometry(0.18, 40),
      new T.MeshBasicMaterial({ map: dial }),
    );
    mount(meter, x, 1.56, -3.714);
    orb("brass", x, 1.56, -3.678, 0.035, 0.035, 0.027);
    const needle = new T.Mesh(
      new T.BoxGeometry(0.013, 0.149, 0.013).translate(0, 0.07, 0),
      mat.iron,
    );
    mount(needle, x, 1.56, -3.702);
    const lever = new T.Group();
    const bar = new T.Mesh(
      new T.CylinderGeometry(0.041, 0.041, 0.291, 24),
      enamel,
    );
    bar.rotation.z = Math.PI * 0.5;
    lever.add(bar);
    for (const j of [-1, 1]) {
      const end = new T.Mesh(
        new T.CylinderGeometry(0.043, 0.043, 0.017, 20),
        mat.brass,
      );
      end.rotation.z = Math.PI * 0.5;
      end.position.x = j * 0.138;
      lever.add(end);
      const arm = new T.Mesh(new T.BoxGeometry(0.03, 0.036, 0.19), mat.brass);
      arm.position.set(j * 0.091, 0, -0.089);
      lever.add(arm);
    }
    mount(lever, x, y, z);
    updates.push((s) => {
      const v = leverPosition(s);
      lever.position.set(x, y + 0.127 * v, z + 0.068 * (1 - v * v));
      needle.rotation.z = -1.12 * v;
      lamp.color.set(s.dark ? red : green);
    });
  }
  return (s) => {
    for (const update of updates) update(s);
  };
}
