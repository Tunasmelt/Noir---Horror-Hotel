import { gesture } from "../shared/gestures.js";
import * as T from "three";
import { start, action, resolve } from "../shared/match.js";
import { createScene } from "../src/engine/scene.js";
import { views } from "../src/views.js";
import { liteMode } from "../src/engine/quality.js";
import { aimPoint } from "../shared/props.js";
const interactions = [
  ["Telephone", 1.16, 2.99, -5.95, 1.94, -0.23],
  ["Generator restart", 0.36, -38.53, -2.26, 1.18, -0.35],
  ["Night watch", 0.32, 12.23, -6.2, 1.1, -0.32],
  ["Radio test", 0.33, 41.53, -2.98, 1.17, -0.3],
  ["Roof lift", 0.32, 1.3, -8.14, -1.19, -0.21],
  ["Evidence practice", 0.48, -9.41, 3.69, 1.18, -0.42],
  ["Battery practice", 0.47, 1.71, 1.67, -0.61, -0.35],
  ["Guest drawer", 0.36, -9.36, 4.02, 1.15, -0.38],
  ["Kitchen cupboard", 0.37, 10.95, 9.36, -0.47, -0.47],
  ["Desk bell", 0.16, 2.29, -5.11, 1.15, -0.29],
  ["Door practice", 0.29, -2.61, 6.84, 0.69, -0.35],
  ["Wardrobe", 0.4, -6.92, 3.57, -0.51, -0.28],
  ["Under bed", 0.36, -7.91, 7.6, 1.23, -0.5],
  ["Rescue", 0.4, 0.38, 5.42, 0, -0.23],
  ["Night watch", 0.64, 12.23, -6.2, 1.1, -0.32],
  ["Kitchen cupboard", 0.2, 10.95, 9.36, -0.47, -0.47],
  ["Door practice", 0.28, -2.61, 6.84, 0.69, -0.35],
  ["Telephone", 2.59, 2.99, -5.95, 1.94, -0.23],
];
export function scenario(i, elapsed) {
  if (i >= 900) {
    const frame = i - 900;
    if (frame >= 52) {
      const id = frame < 74 ? 27 : 22;
      const shot = scenario(id, ((frame - 52) % 22) * 0.036);
      return { ...shot, expected: undefined };
    }
    const count = Math.min(5, Math.floor(frame / 4));
    const shot = scenario(count);
    for (const q of shot.s.players.slice(1)) {
      q.yaw += 0.17 * Math.sin(frame * 0.128 + q.id * 0.6);
      q.pitch = -0.62 + 0.1 * Math.sin(frame * 0.15 + q.id * 0.88);
    }
    if (frame > 41) shot.s.dark = 0;
    return { ...shot, label: "Gallery  /  Six players" };
  }
  const s = start([0, 1, 2, 3, 4, 5]),
    [p, q, r] = s.players;
  s.time = 889;
  Object.assign(p, { x: 0, z: 7.4, yaw: 0, pitch: -0.23, light: false });
  for (const player of s.players.slice(1))
    Object.assign(player, {
      x: (player.id - 3) * 1.18,
      z: 3.6 - 0.12 * Math.abs(3 - player.id),
      yaw: Math.PI + 0.04 * (3 - player.id),
      pitch: -0.54,
      light: player.id <= i,
      motion: "Idle",
      out: i >= 10 && player !== q,
    });
  if (i < 10) {
    s.dark = 18;
    if (i === 6) for (const a of s.players) a.light = false;
    return {
      s,
      p,
      label: i === 6 ? "Switch off" : i + " active",
      expected: i === 6 ? 0 : i,
    };
  }
  if (i < 20) {
    Object.assign(p, { x: -1.6, z: 5, yaw: Math.PI / 2, pitch: -0.23 });
    Object.assign(q, { x: -5.4, z: 5, yaw: -Math.PI / 2, pitch: -0.4 });
    s.open[1] = i !== 10;
    const [label, state] = [
      ["Closed door", {}],
      ["Open door", {}],
      ["Empty cell", { battery: 0 }],
      ["Wardrobe", { hidden: 2 }],
      ["Captured", { caught: true }],
      ["CCTV", { camera: true }],
      ["Prone", { motion: "Prone" }],
      ["Escaped", { out: true }],
      ["Off", { light: false }],
      ["Low battery", { battery: 6 }],
    ][i - 10];
    Object.assign(q, state);
    return { s, p, label, expected: i === 11 || i === 19 ? 1 : 0 };
  }
  const [name, t, px, pz, pyaw, ppitch] = interactions[i - 20];
  const [, x, z, yaw, pitch] = views.find((v) => v[0] === name) || [
    null,
    0,
    3.4,
    -Math.PI / 2,
    -0.2,
  ];
  Object.assign(q, { x, z, yaw, pitch, light: true });
  Object.assign(p, { x: px, z: pz, yaw: pyaw, pitch: ppitch });
  s.players = [p, q, r];
  Object.assign(r, { out: false, x: 0, z: 18, light: false });
  if (i === 21) s.dark = 20;
  if (i === 22 || i === 34) s.found = [2];
  if (i === 23) s.found = [0, 1, 2];
  if (i === 26) q.battery = 12;
  if (i === 33) Object.assign(r, { x: 0.91, z: 3.4, caught: true });
  if (i === 35) s.fixtures = { pantry: { age: 1, start: 0 } };
  if (i === 36) s.open[1] = true;
  const use = action(s, q);
  if (!use) throw new Error("Unavailable " + name);
  use[1]();
  for (let dt = elapsed ?? t; dt > 1e-6; dt -= 0.02)
    resolve(s, Math.min(dt, 0.02));
  return { s, p, label: use[0], expected: i >= 31 && i <= 34 ? 0 : 1 };
}
export async function prepare() {
  const canvas = document.createElement("canvas"),
    out = document.createElement("canvas"),
    ctx = out.getContext("2d");
  out.width = 960;
  out.height = 540;
  let clock = 0,
    errors,
    scene,
    cast;
  performance.now = () => clock;
  const game = createScene(
    canvas,
    true,
    (e) => {
      errors = e;
    },
    (a, b) => {
      scene = a;
      cast = b;
    },
  );
  const { s, p } = scenario(0);
  game.render(s, p, p.yaw, p.pitch);
  for (let i = 0; i < 160 && cast.size !== 5 && !errors; i++)
    await new Promise((r) => setTimeout(r, 80));
  if (errors) throw errors;
  if (cast.size !== 5) throw Error("Character load timeout");
  return (index) => {
    const { s, p, label, expected } = scenario(index);
    clock += 60;
    game.render(s, p, p.yaw, p.pitch);
    if (errors) throw errors;
    const pools = scene.children.filter(
      (o) =>
        o.isSpotLight && o.name.startsWith("Field spill") && o.intensity > 0,
    );
    const owners = pools.map((o) => o.userData.owner);
    const lenses = [...cast].filter(
      ([, a]) =>
        a.scene.visible &&
        a.litLamp?.visible &&
        a.litLamp.getObjectByName("Lamp lens").material.emissiveIntensity > 0,
    ).length;
    let errorMM = 0;
    for (const beam of pools) {
      const player = s.players.find((q) => q.id === beam.userData.owner);
      const lamp = cast.get(player.role).litLamp;
      const axis = lamp.getWorldDirection(new T.Vector3());
      const dir = beam.target.position.clone().sub(beam.position).normalize();
      const start = lamp
        .getWorldPosition(new T.Vector3())
        .addScaledVector(axis, 0.17 * lamp.parent.scale.x);
      errorMM = Math.max(errorMM, start.distanceTo(beam.position) * 1000);
      if (dir.dot(axis) < 0.99999 || errorMM > 0.1 || !beam.castShadow)
        throw Error("Detached beam " + label);
    }
    if (
      expected != null &&
      (Math.min(expected, liteMode() ? 1 : 5) !== pools.length ||
        new Set(owners).size !== pools.length ||
        lenses !== (index === 10 ? 1 : expected))
    )
      throw Error(label + " beams " + owners + " lenses " + lenses);
    const q = s.players[1],
      goal = aimPoint(s, q),
      hand = cast.get(q.role).scene.getObjectByName("HandR");
    const wrist =
      goal && q.hidden == null
        ? Math.round(
            hand
              .getWorldPosition(new T.Vector3())
              .distanceTo(new T.Vector3(goal.x, goal.y, goal.z)) * 1000,
          )
        : undefined;
    const pose = gesture(q);
    let boneGapMM;
    if (
      goal &&
      pose.reach > 0.99 &&
      q.hidden == null &&
      q.gesture.partner == null &&
      !q.gesture.collected
    ) {
      const pad = cast
        .get(q.role)
        .scene.getObjectByName(pose.point ? "Index3R" : "Middle2R");
      boneGapMM = Math.round(
        pad
          .getWorldPosition(new T.Vector3())
          .distanceTo(new T.Vector3(goal.x, goal.y, goal.z)) * 1000,
      );
    }
    ctx.drawImage(canvas, 0, 0, 960, 540);
    const g = ctx.createLinearGradient(0, 0, 0, 98);
    g.addColorStop(0, "#080809f0");
    g.addColorStop(1, "#08080900");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 98);
    ctx.fillStyle = "#f2c78c";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("N O I R      /      THE HOLLOW HOTEL     0.9.7", 24, 26);
    ctx.textAlign = "right";
    ctx.fillText(
      "OBSERVER     /     " +
        (liteMode() ? "LITE" : "FULL") +
        "     /     " +
        pools.length +
        " BEAM" +
        (pools.length === 1 ? "" : "S"),
      936,
      26,
    );
    ctx.font = "28px Georgia";
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff4dc";
    ctx.fillText(label, 23, 60);
    return {
      image: out.toDataURL("image/jpeg", 0.96).split(",")[1],
      label,
      owners,
      lenses,
      errorMM: +errorMM.toFixed(4),
      wrist,
      boneGapMM,
    };
  };
}
