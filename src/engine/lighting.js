import {motionPreference,settings} from "../settings.js";
import { level } from "../../shared/levels.js";
import { motes } from "./motes.js";
import { moon } from "./moon.js";
import { ceilingKey } from "./shadow.js";
import * as T from "three";
import { place } from "../../shared/world.js";
const { smoothstep } = T.MathUtils;
export function stormClock(s, t) {
  return s?.practiceClock ? 889 - (t % 18) : (s?.time ?? 889);
}
export function lightState(eye, blackout, time, clock, reduced) {
  const outside = eye.x > 25 || eye.z > 10,
    basement = eye.x < -25;
  const pulse = clock % 18;
  const lightning = reduced ? 0 : 1 - smoothstep(pulse, 0.015, 0.24);
  const flicker =
    !reduced && pulse > 2 && pulse < 2.32 && Math.sin(time * 47) > 0;
  const power = blackout ? 0 : flicker ? 0.32 : 1;
  return {
    outside,
    basement,
    power,
    sky:
      (outside ? 0.82 : basement ? 0.48 : 0.52) * (blackout ? 0.45 : 1) +
      lightning * (basement ? 0.08 : outside ? 0.95 : 0.46),
    fog: outside
      ? 0x263954
      : basement
        ? 0x152731
        : blackout
          ? 0x101c30
          : 0x182438,
    density: outside ? 0.065 : basement ? 0.078 : 0.063,
  };
}
function glowMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d"),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, alpha] of [
    [0, 1],
    [0.12, 0.52],
    [0.26, 0.19],
    [0.56, 0.05],
    [1, 0],
  ])
    grad.addColorStop(r, "rgba(255,255,255," + alpha + ")");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
function lens() {
  const n = 128,
    a = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const radius = Math.hypot(i - 63.5, j - 63.5) / 64;
      const level =
        255 *
        (0.43 +
          0.56 * Math.exp(-radius * radius * 10) +
          0.13 * Math.exp(-Math.pow((radius - 0.61) * 18, 2)));
      a.set([level, level, level, 255], (j * n + i) * 4);
    }
  const tex = new T.DataTexture(a, n, n);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
// The fixtures own their glow even when a real point light is reassigned.
export function lighting(scene, camera, renderer, k, lite) {
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;
  scene.background = new T.Color(0x172235);
  scene.fog = new T.FogExp2(0x182438, 0.058);
  const ambient = new T.HemisphereLight(0xb1d6ff, 0x635577, 0.55);
  const options=settings();
  const pool = Array.from({ length: options.localLights || (lite ? 4 : 6) }, () => new T.PointLight());
  const torch = new T.SpotLight(0xfff0dc, 0, 17, 0.47, 0.65);
  torch.name = "Flashlight";
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = (options.shadowMode==="hard" || (options.shadowMode==="auto" && lite))
    ? T.BasicShadowMap : T.PCFShadowMap;
  torch.castShadow = true;
  torch.shadow.mapSize.setScalar(lite ? 256 : 768);
  torch.shadow.bias = -0.00032;
  torch.shadow.normalBias = 0.017;
  torch.shadow.camera.near = 0.11;
  torch.shadow.radius = 1.4;
  if (!lite) torch.map = lens();
  torch.position.set(0.105, -0.1, -0.06);
  camera.add(torch, torch.target);
  scene.add(ambient, ...pool, camera);
  const windowKey = lite ? null : moon(scene);
  const key = lite ? null : ceilingKey(scene, camera, k.lamps);
  const dust = lite ? null : motes(scene, camera);
  const map = glowMap(),
    halos = [];
  for (const [x, y, z, c, f] of k.lamps) {
    const window = c === 0x8fcfff;
    if (window || f < 3) continue;
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        blending: T.AdditiveBlending,
        color: c,
        opacity: 0.5,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    sprite.position.set(x, y + (f === 22 ? 0.13 : 0), z);
    sprite.scale.setScalar(f > 12 ? 2.55 : 1.45);
    sprite.userData.gallery = place({ x, z }) === "Gallery corridor";
    sprite.renderOrder = 2;
    scene.add(sprite);
    halos.push(sprite);
  }
  const reduced = motionPreference();
  const all = k.lamps.map(([x, y, z, c, f]) => ({
    x,
    y,
    z,
    c,
    f,
    room: place({ x, z }),
    score: 0,
  }));
  const byFloor = Object.fromEntries(
    ["main", "roof", "basement"].map((name) => [
      name,
      all.filter((a) => level(a) === name),
    ]),
  );
  return (s, t, beam) => {
    const eye = camera.position,
      candidates = byFloor[level(eye)],
      room = place(eye);
    const state = lightState(
      eye,
      s?.dark > 0,
      t,
      stormClock(s, t),
      reduced.matches,
    );
    const { power } = state;
    renderer.toneMappingExposure = 1.08 * settings().exposure / 100;
    dust?.(t, beam, state.outside, reduced.matches || !settings().particles);
    const gallery = s?.dim > 0 ? 0.058 : 1;
    const active = key?.(power, t, gallery);
    windowKey?.(eye, state.sky);
    ambient.intensity = state.sky * (state.outside ? 1 : 0.86);
    ambient.color.set(
      state.basement ? 0x82c8d6 : state.outside ? 0x84b8ff : 0x95bbec,
    );
    scene.fog.color.set(state.fog);
    scene.fog.density = state.density;
    for (const [m, base] of k.fixtures)
      m.color
        .copy(base)
        .multiplyScalar(
          0.009 + power * 1.7 * (m.userData.gallery ? gallery : 1),
        );
    for (const sprite of halos) {
      const d = sprite.position.distanceTo(eye);
      sprite.visible =
        power > 0 && d < 15 && level(sprite.position) === level(eye);
      sprite.material.opacity =
        power *
        (sprite.userData.gallery ? gallery : 1) *
        0.79 *
        smoothstep(d, 0.8, 2) *
        (1 - smoothstep(d, 9, 15));
    }
    // Keeping the lamp in the shader avoids a second compilation on toggle.
    torch.position.set(beam.origin?.x ?? .105, beam.origin?.y ?? -.1, beam.origin?.z ?? -.06);
    torch.intensity = beam.on ? beam.power * 0.96 : 0;
    torch.shadow.autoUpdate = beam.on;
    torch.target.position.set(
      beam.x * 4,
      (beam.y + (beam.floorAim || 0)) * 4,
      -4,
    );
    for (const a of candidates) {
      const d = Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z);
      a.score = d + (room === a.room ? 0 : 1.28) - (a.f >= 15 ? 0.62 : 0);
    }
    candidates.sort((a, b) => a.score - b.score);
    pool.forEach((l, i) => {
      const a = candidates[i];
      if (!a) {
        l.intensity = 0;
        return;
      }
      const window = a.c === 0x8fcfff;
      const fade = smoothstep(
        (candidates[pool.length]?.score ?? Infinity) - a.score,
        0,
        1.4,
      );
      l.position.set(a.x, a.y, a.z);
      l.color.set(a.f === 22 ? 0xffc18c : a.c);
      l.distance = a.f >= 15 ? 5.5 : 3.7;
      l.intensity =
        (active && a.x === active[0] && a.z === active[2] ? 0.42 : 1) *
        a.f *
        (a.f === 22 ? 0.65 : 0.96) *
        (a.c === 0xff6036
          ? s.dark > 0
            ? 1.35
            : 0.38
          : window
            ? 1.36
            : power) *
        (a.room === "Gallery corridor" ? gallery : 1) *
        (0.24 + 0.76 * fade);
    });
    return state;
  };
}
