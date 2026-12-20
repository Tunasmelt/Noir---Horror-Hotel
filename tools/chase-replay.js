// Render a repeatable 20 fps playthrough and a slower spectator replay.
import * as T from "three";
import { chaseState, chaseHud, chaseStep } from "../shared/chase.js";
import { vaultPose } from "../shared/vault.js";
import { gait } from "../shared/gait.js";
import { ease } from "../shared/props.js";
import { actor } from "../src/engine/actors.js";
import { hotel } from "../src/engine/hotel.js";
import { footShadows } from "../src/engine/shadow.js";
import { hands } from "../src/engine/hands.js";

export async function reel() {
  const tape = [],
    s = chaseState();
  let cue = -1;
  for (let i = 0; i < 441; i++) {
    if (cue < 0 && chaseHud(s).hint.startsWith("Vault now")) cue = i;
    const yaw = -1.05 * ease(2.64, 2.94, i / 100);
    chaseStep(
      s,
      {
        yaw,
        run: true,
        x: 0,
        z: -1,
        light: false,
        vault: cue >= 0 && i === cue + 18,
      },
      0.01,
    );
    tape.push(structuredClone(s));
  }
  if (s.trial.result !== "Escaped")
    throw new Error("Replay did not reach the lift");
  const W = 960,
    H = 540;
  const renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(W, H);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(72, 16 / 9, 0.05, 55);
  const update = hotel(scene, camera, renderer, false);
  const cast = await Promise.all(
    ["Silencer", "Detective"].map((name) => actor(name, false)),
  );
  for (const a of cast) {
    a.feet = footShadows(a.scene);
    scene.add(a.scene, a.feet.group);
  }
  const draw = hands(renderer);
  await draw.equip("Detective");
  const page = document.createElement("canvas");
  page.width = W;
  page.height = H;
  const g = page.getContext("2d"),
    step = gait();
  function text(message, x, y, font, color = "#f4ca8e") {
    g.fillStyle = color;
    g.font = font;
    g.fillText(message, x, y);
  }
  return (i) => {
    const first = i < 84;
    const n = first ? i * 5 : Math.round((i - 84) * 2.5);
    const state = tape[n],
      [h, p] = state.players;
    const dt = first ? 0.05 : 0.025;
    const pose = step(p, dt),
      jump = vaultPose(p);
    Object.assign(pose, {
      arc: jump.lift,
      brace: jump.brace,
      land: jump.land,
      cover: 0,
      light: { x: 0, y: 0, raised: 0, on: false, press: 0, power: 0 },
    });
    if (first) {
      camera.position.set(p.x, pose.height + jump.rise, p.z);
      camera.rotation.set(-0.11 - 0.2 * jump.brace, p.yaw, pose.roll, "YXZ");
      camera.fov = 75 + pose.run * 4;
    } else if (n < 191) {
      camera.position.set(-1.55, 1.25, p.z - 3.05);
      camera.lookAt(0.3, 1, p.z + 0.75);
      camera.fov = 52;
    } else if (n >= 292) {
      camera.position.set(-1.99, 1.64, -8.88);
      camera.lookAt(p.x, 1.07, p.z);
      camera.fov = 63;
    } else {
      camera.position.set(-3.32, 1.88, -5.41);
      camera.lookAt(0, 1.23 + 0.18 * jump.lift, Math.max(-6.8, p.z + 0.64));
      camera.fov = 62;
    }
    camera.updateProjectionMatrix();
    for (const [j, q] of state.players.entries()) {
      const a = cast[j];
      a.scene.visible = !first || !j;
      a.scene.position.set(q.x, 1.29 * vaultPose(q).lift, q.z);
      const target = q.vault ? Math.PI : (q.direction ?? Math.PI);
      const delta = target - a.scene.rotation.y;
      if (i === 0 || i === 84) a.scene.rotation.y = target;
      else
        a.scene.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) *
          (1 - Math.exp(-18 * dt));
      a.play(q.motion || "Idle", dt, q);
      a.feet.refresh(a.scene.visible && !q.vault);
    }
    update(state, p, 10 + n / 100, pose.light);
    renderer.render(scene, camera);
    if (first) draw(p, n / 100, dt, false, pose);
    g.drawImage(renderer.domElement, 0, 0);
    const grad = g.createLinearGradient(0, 0, 0, 130);
    grad.addColorStop(0, "#080608ef");
    grad.addColorStop(1, "#08060800");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, 130);
    text(
      "N O I R    /    THE HOLLOW HOTEL                                      0.8",
      28,
      28,
      "bold 12px sans-serif",
    );
    const result = state.trial.result;
    const title =
      result ||
      (p.vault ? "Running vault" : p.z < -7 ? "Roof lift" : "Gallery sprint");
    text(title, 26, 66, "32px Georgia", "#fff4de");
    text(
      first ? "FIRST PERSON" : "REPLAY   /   ½ SPEED",
      770,
      28,
      "bold 13px sans-serif",
    );
    text(
      state.trial.elapsed.toFixed(2) + " s",
      770,
      65,
      "26px Georgia",
      "#fff4de",
    );
    g.fillStyle = "#0d0b0ad9";
    g.fillRect(24, 466, 208, 53);
    text(
      "STAMINA      " + Math.floor(p.energy) + "%",
      39,
      488,
      "bold 13px sans-serif",
    );
    g.fillStyle = "#634e39";
    g.fillRect(39, 499, 178, 4);
    g.fillStyle = "#e7bf86";
    g.fillRect(39, 499, 1.78 * p.energy, 4);
    return page.toDataURL("image/jpeg", 0.95).split(",")[1];
  };
}
