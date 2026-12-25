import {staticBatches} from "./staticBatches.js";
import {motionPreference} from "../settings.js";
import { screenHotel } from "./occlusion.js";
import { directory } from "./directions.js";
import { level } from "../../shared/levels.js";
import { wet } from "./sky.js";
import { plant } from "./plant.js";
import { serviceWing } from "./serviceWing.js";
import { guestStories } from "./guests.js";
import { house } from "./house.js";
import { northWing } from "./north.js";
import { stations } from "./panels.js";
import { deskPhone } from "./telephone.js";
import { scatter } from "./scatter.js";
import { storageModels } from "./storage.js";
import { bellTravel } from "../../shared/props.js";
import { insert } from "./inserts.js";
import { furnish } from "./props.js";
import { placements, recordPoint } from "../../shared/placements.js";
import { dossier } from "./evidence.js";
import {
  latchEnd,
  leverAngle,
  returnPoint,
  doorFraction,
  doorPose,
  ease,
} from "../../shared/props.js";

import { lighting } from "./lighting.js";
import { traces } from "./details.js";
import { courtyard, roof, weather } from "./exterior.js";
import { basement, kitchen, security } from "./service.js";
import { guest, corridor } from "./rooms.js";
import * as T from "three";
import { kit } from "./kit.js";
import { shell, reception } from "./lobby.js";
import { doors, items, walls } from "../../shared/world.js";
export function hotel(scene, camera, renderer, lite = false, lightVolumes = null) {
  const k = kit(scene, lite);
  const layers = [],
    catches = [];
  function layer(name, build) {
    const before = scene.children.length;
    build();
    const updatePanels = stations(k, name);
    k.section();
    for (const p of placements)
      if (
        p.layer === name &&
        p.interaction !== "collect" &&
        p.model !== "gauge"
      ) {
        const w =
          ({
            case: 1.2,
            bell: 0.44,
            telephone: 0.73,
            key: 0.27,
            books: 0.6,
            clock: 0.54,
            cup: 0.32,
            bottle: 0.24,
            recorder: 0.78,
            crate: 1.5,
            urn: 1.25,
            cloche: 0.7,
          }[p.model] || 0.3) * p.scale;
        k.shade(p.x, p.z, w, w * 0.78, p.y ? p.y + 0.002 : 0.021);
      }
    pickups.push(...furnish(scene, name, lite, cache));
    k.finish();
    layers.push({ name, updatePanels, objects: scene.children.slice(before) });
  }
  let updateService,
    updateHouse,
    updatePhone,
    updateDebris,
    updateFurniture,
    clues,
    panels,
    storm,
    rooftop,
    roofWet,
    yardWet,
    gate;
  const cache = new Map(),
    pickups = [];
  layer("main", () => {
    shell(k);
    northWing(k);
    reception(k);
    updateHouse = house(k);
    updatePhone = deskPhone(scene, lite);
    // Room modules
    guest(k);
    guestStories(k);
    updateFurniture = storageModels(k);
    corridor(k);
    directory(k);
    kitchen(k);
    security(k);
    updateService = serviceWing(k);
    gate = courtyard(k);
    yardWet = wet(k, false);
    storm = weather(scene, k);
    clues = items.map(({ x, z }, i) => {
      const y = recordPoint({ x, z }, i).y - 0.28;
      if (i === 3) {
        k.box("wood", x, 0.517, z - 0.65, 1.1, 1.034, 0.592);
        for (const side of [-1, 1]) {
          k.box(
            "iron",
            x + side * 0.489,
            0.516,
            z - 0.347,
            0.051,
            0.957,
            0.019,
          );
          k.box(
            "brass",
            x + side * 0.489,
            0.922,
            z - 0.329,
            0.034,
            0.048,
            0.022,
          );
        }
        for (let j = 0; j < 3; j++) {
          k.box(0x3a2420, x, 0.21 + j * 0.302, z - 0.346, 0.837, 0.274, 0.019);
          k.box("wood", x, 0.21 + j * 0.302, z - 0.329, 0.793, 0.231, 0.023);
          k.box("brass", x, 0.218 + j * 0.302, z - 0.298, 0.245, 0.041, 0.042);
        }
        k.box("brass", x, 1.029, z - 0.65, 1.15, 0.036, 0.622);
      }
      const front = recordPoint({ x, z }, i).z;
      const group = dossier(k, i);
      insert(k, group, i);
      scene.add(group);
      group.position.set(x, y, front);
      group.userData.home = group.position.clone();
      return group;
    });
    k.box("wood", 3.61, 0.97, 0.12, 0.44, 0.14, 0.84);
    k.box("brass", 3.61, 0.96, 0.12, 0.448, 0.018, 0.85);
    for (const z of [-0.17, 0.42])
      k.box("wood", 3.73, 0.71, z, 0.175, 0.43, 0.08);
    traces(k);
    updateDebris = scatter(scene);
    k.finish();
    panels = doors.map(([x, z], i) => {
      catches.push(
        [-1, 1].map((side) => {
          const point = returnPoint(i, side);
          const ring = new T.Mesh(
            new T.CylinderGeometry(0.071, 0.071, 0.025, 24),
            k.mat.brass,
          );
          ring.position.set(x + side * 0.265, point.y, point.z);
          ring.rotation.z = Math.PI / 2;
          const cap = new T.Mesh(
            new T.CylinderGeometry(0.048, 0.048, 0.042, 24),
            k.mat.brass,
          );
          cap.name = "Door return";
          cap.rotation.z = Math.PI / 2;
          cap.position.set(point.x - side * 0.021, point.y, point.z);
          scene.add(ring, cap);
          return cap;
        }),
      );

      const m = new T.Mesh(new T.BoxGeometry(0.25, 2.4, 2), k.mat.wood);
      scene.add(m);
      m.scale.z = latchEnd(i);
      m.position.set(x, 1.2, z);
      for (const s of [-1, 1]) {
        for (const dy of [-0.565, 0.525]) {
          const pane = new T.Mesh(
            new T.BoxGeometry(0.03, 0.86, 1.59),
            k.mat.wood,
          );
          pane.position.set(0.13 * s, dy, 0);
          m.add(pane);
        }
        const handle = new T.Mesh(
          new T.SphereGeometry(0.051, 14, 10),
          k.mat.brass,
        );
        handle.position.set(0.226 * s, -0.16, 0.72);
        m.add(handle);
        const plate = new T.Mesh(
          new T.BoxGeometry(0.035, 0.29, 0.137),
          k.mat.brass,
        );
        plate.position.set(0.137 * s, -0.19, 0.72);
        m.add(plate);
        const latch = new T.Mesh(
          new T.CylinderGeometry(0.024, 0.027, 0.202, 16),
          k.mat.brass,
        );
        latch.position.z = -0.112;
        latch.rotation.x = Math.PI / 2;
        for (const z of [-0.05, -0.193, -0.208]) {
          const collar = new T.Mesh(
            new T.CylinderGeometry(0.031, 0.031, 0.009, 16),
            k.mat.brass,
          );
          collar.rotation.x = Math.PI / 2;
          collar.position.z = z;
          handle.add(collar);
        }
        const stem = new T.Mesh(
          new T.CylinderGeometry(0.03, 0.033, 0.092, 12),
          k.mat.brass,
        );
        stem.rotation.z = Math.PI / 2;
        stem.position.x = -s * 0.043;
        handle.add(stem);
        handle.add(latch);
      }
      return m;
    });
  });
  let updatePlant;
  layer("basement", () => {
    basement(k);
    updatePlant = plant(k);
  });
  layer("roof", () => {
    rooftop = roof(k);
    roofWet = wet(k, true);
  });
  for (const [, model] of pickups) insert(k, model);
  const deskBell = scene.getObjectByName(
    placements.find((p) => p.model === "bell").id,
  );
  const plunger = deskBell.geometry.attributes.position;
  const moving = [];
  for (let i = 0; i < plunger.count; i++)
    if (plunger.getY(i) > 0.155) moving.push([i, plunger.getY(i)]);
  let pressed = 0;
  const illuminate = lighting(scene, camera, renderer, k, lite);
  panels.forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
  });
  const opaqueWalls = walls.filter(([x, z]) => Math.abs(x) <= 25 && z <= 10 && z !== -6.5);
  screenHotel(layers[0].objects, camera.position, opaqueWalls, lightVolumes);
  for (const layer of layers)
    layer.compact = staticBatches(layer.objects, camera, layer.name === "main" ? opaqueWalls : null);
  let currentLayer;
  const reduced = motionPreference();
  return (s, p, t, beam) => {
    const here = level(camera.position);
    if (currentLayer !== here) {
      for (const layer of layers)
        for (const obj of layer.objects) obj.visible = here === layer.name;
      currentLayer = here;
    }
    const activeLayer=layers.find((l) => l.name === here);
    activeLayer.compact?.();
    activeLayer.updatePanels(s);
    if (here === "main") {
      updatePhone(s);
      updateHouse(s);
      updateService(s, reduced.matches);
    }
    if (here === "basement") updatePlant(s);
    if (here === "main") updateFurniture(s, reduced.matches);
    if (here === "main") updateDebris(s, reduced.matches);
    const push = bellTravel(s);
    if (push !== pressed) {
      for (const [i, y] of moving)
        plunger.setY(i, y - (push * 0.018) / deskBell.scale.y);
      plunger.needsUpdate = true;
      pressed = push;
    }
    const state = illuminate(s, t, beam);
    for (const [entry, m] of pickups) {
      m.visible = entry.layer === here && !s?.taken?.includes(entry.id);
      m.position.set(entry.x, entry.y, entry.z);
      m.rotation.set(0, entry.yaw, 0);
      m.scale.setScalar(entry.scale);
    }
    const local = p?.gesture;
    const object =
      local?.record != null
        ? clues[local.record]
        : local?.cell
          ? pickups.find(([entry]) => entry.id === local.cell)?.[1]
          : null;
    clues.forEach((m, j) => {
      m.visible =
        here === "main" && !s?.found.includes(j) && (s?.found.length ?? 0) < 3;
      m.position.copy(m.userData.home);
      m.rotation.set(0, 0, 0);
      m.scale.setScalar(1);
    });
    panels.forEach((m, i) => {
      m.visible = here === "main";
      if (!m.visible) return;
      const fraction = s ? doorFraction(s, i) : 0;
      const { x, z, angle } = doorPose(i, fraction, s?.hinges?.[i]);
      m.position.set(x, 1.2, z);
      m.rotation.y = angle;
      const player = s?.players.find((q) => q.gesture?.door === i);
      const amount = leverAngle(player?.gesture);
      catches[i].forEach((cap, j) => {
        const side = j ? 1 : -1;
        const g = player?.gesture;
        cap.position.x =
          returnPoint(i, side, g?.returnCatch && g.side === side ? g : null).x -
          side * 0.021;
      });
      for (const child of m.children)
        if (child.children.length) child.rotation.x = amount;
    });
    const eye = camera.position;
    storm(eye, t);
    if (here === "main") {
      gate(s, reduced.matches);
      yardWet(t, reduced.matches);
    }
    if (here === "roof") {
      rooftop(s);
      roofWet(t, reduced.matches);
    }
    return { ...state, object, clues, pickups };
  };
}
