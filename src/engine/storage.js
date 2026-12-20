import { guests } from "../../shared/guests.js";
import * as T from "three";
import { fixtureFraction } from "../../shared/props.js";
import { pantry } from "../../shared/fixtures.js";
import { prop } from "./props.js";

// Only the moving parts are independent meshes. Shelves and carcasses stay batched.
export function storageModels(k) {
  const { wood, brass, iron } = k.mat;
  const cube = new T.BoxGeometry(),
    pin = new T.CylinderGeometry(0.5, 0.5, 1, 14);
  const inside = new T.MeshStandardMaterial({
    color: 0x28161a,
    roughness: 0.8,
  });
  const green = new T.MeshStandardMaterial({
    color: 0x315451,
    metalness: 0.25,
    roughness: 0.5,
  });
  const moving = [];
  function piece(group, mat, x, y, z, w, h, d, geo = cube) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.receiveShadow = true;
    group.add(m);
    return m;
  }
  function part(id, x, y, z, dx, dz) {
    const group = new T.Group();
    group.name = id;
    k.mount(group, x, y, z);
    moving.push({ group, id, x, z, dx, dz });
    return group;
  }
  for (const [i, desk] of guests.entries()) {
    const paper = new T.MeshBasicMaterial({
      map: k.paint(
        (c, w, h) => {
          c.fillStyle = "#e7cc91";
          c.fillRect(0, 0, w, h);
          c.strokeStyle = "#80462c";
          c.lineWidth = 3;
          c.strokeRect(9, 9, w - 18, h - 18);
          c.fillStyle = "#76352d";
          c.font = "bold 34px Georgia";
          c.fillText("HOLLOW HOTEL", 22, 54);
          c.font = "bold 23px monospace";
          c.fillStyle = "#342019";
          c.fillText("STAFF MEMO   /   " + desk.number, 24, 94);
          c.fillText(desk.name, 24, 144);
          c.fillText(desk.title, 24, 182);
        },
        360,
        210,
      ),
    });

    const tray = part("drawer" + i, desk.x, 0.757, desk.z + 0.465, 0, 0.3);
    piece(tray, wood, 0, 0, 0, 1.85, 0.176, 0.031);
    piece(tray, inside, 0, -0.088, -0.168, 1.82, 0.026, 0.318);
    for (const sign of [-1, 1]) {
      piece(tray, wood, sign * 0.904, 0, -0.166, 0.03, 0.157, 0.303);
      piece(
        tray,
        brass,
        sign * 0.46,
        0,
        0.053,
        0.027,
        0.181,
        0.027,
        pin,
      ).rotation.z = Math.PI / 2;
      for (const offset of [-0.089, 0.089])
        piece(tray, brass, sign * 0.46 + offset, 0, 0.032, 0.046, 0.05, 0.061);
    }
    piece(tray, inside, -0.46, -0.012, -0.154, 0.421, 0.131, 0.243);
    const note = piece(tray, paper, -0.46, 0.059, -0.154, 0.386, 0.004, 0.218);
    note.rotation.y = 0.047;
    piece(tray, brass, 0.2, -0.055, -0.16, 0.245, 0.025, 0.04);
    for (const side of [-1, 1]) {
      if (i > 1) break;
      const z = desk.z + 3;
      const panel = part(
        "ward" + i * 2,
        -5.47 + side * 0.489,
        1.32,
        z - 3.59,
        side * 0.49,
        0,
      );
      // Real slots let the hidden player see the room from behind the doors.
      for (const edge of [-1, 1]) {
        piece(panel, wood, edge * 0.408, 0, 0.022, 0.125, 2.33, 0.081);
        piece(panel, inside, edge * 0.352, 0, 0.055, 0.018, 2.28, 0.037);
        piece(panel, brass, edge * 0.444, 0, 0.07, 0.007, 2.27, 0.014);
        const y = edge > 0 ? 0.76 : -0.745;
        piece(panel, inside, 0, y, 0, 0.72, 0.842, 0.051);
        piece(panel, wood, 0, y, 0.04, 0.673, 0.781, 0.055);
        piece(panel, brass, 0, edge * 0.342, 0.058, 0.712, 0.011, 0.017);
      }
      for (let j = -5; j <= 5; j++) {
        const slat = piece(
          panel,
          wood,
          0,
          0.014 + j * 0.061,
          0.016,
          0.705,
          0.024,
          0.047,
        );
        slat.rotation.x = -0.18;
      }
      piece(panel, brass, -side * 0.366, -0.13, 0.13, 0.05, 0.269, 0.05, pin);
    }
    if (i > 1) continue;
    const z = desk.z + 3;
    k.box(0x110d10, -5.47, 1.3, z - 4.62, 1.84, 2.31, 0.014);
    k.tube("brass", -5.47, 2.25, z - 3.59, 0.023, 1.72, 0.023, 0, Math.PI / 2);
    for (const s of [-1, 1])
      k.box(0x30242a, -5.47 + s * 0.74, 1.55, z - 4.27, 0.22, 1.23, 0.03);
  }
  // Sliding enamel front clears the narrow service aisle.
  const { x, y, z } = pantry;
  const front = part("pantry", x + 0.07, 0.55, z, 0, 0.86);
  piece(front, green, 0, 0, 0, 0.052, 0.802, 1);
  piece(front, iron, -0.03, 0, 0, 0.012, 0.665, 0.84);
  piece(front, green, -0.04, 0.02, 0, 0.016, 0.61, 0.776);
  piece(front, brass, -0.07, y - 0.55, 0, 0.045, 0.038, 0.382);
  k.box(0x101717, 12.436, 0.55, z, 0.016, 0.796, 0.99);
  k.box("wood", 12.29, 0.253, z, 0.32, 0.061, 0.99);
  const timer = prop("clock", k.lite);
  timer.name = "Kitchen timer";
  timer.rotation.y = -Math.PI / 2;
  timer.scale.setScalar(1.29);
  k.mount(timer, 12.287, 0.285, z);
  // Retract the facade far enough to clear the timer case while sliding.

  for (const sign of [-1, 1])
    k.box("iron", 12.275, 0.55, z + sign * 0.498, 0.328, 0.802, 0.024);
  k.box("iron", 12.275, 0.941, z, 0.328, 0.024, 1.02);
  const dot = piece(
    timer,
    new T.MeshBasicMaterial({ color: 0xff4924 }),
    0,
    0.186,
    0.107,
    0.018,
    0.018,
    0.012,
  );
  return (s, reduced) => {
    const t = s?.timer?.remaining || 0;
    dot.visible = t > 6.4;
    timer.rotation.z =
      t > 6.4 && t <= 8 && !reduced ? 0.057 * Math.sin(61 * t) : 0;

    for (const a of moving) {
      const f = fixtureFraction(s, a.id);
      a.group.position.x = a.x + f * a.dx;
      a.group.position.z = a.z + f * a.dz;
    }
  };
}
