import { makeFinishes } from "./finishes.js";
import * as T from "three";
// All finishes and graphics are generated locally with a stable seed.
export function kit(scene, lite = false) {
  let seed = 8341;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function paint(draw, w = 512, h = 512) {
    const a = document.createElement("canvas");
    a.width = w;
    a.height = h;
    const c = a.getContext("2d");
    draw(c, w, h);
    const tex = new T.CanvasTexture(a);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }
  const mat = makeFinishes(lite);
  const batches = new Map(),
    materials = new Map(),
    cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.5, 0.5, 1, lite ? 10 : 16),
    ball = new T.SphereGeometry(0.5, lite ? 8 : 12, lite ? 6 : 8);
  const solid = new T.MeshLambertMaterial({color:0xffffff});
  const rgb = (c) => {
    if (mat[c]) return mat[c];
    if (c?.isMaterial) return c;
    if (!materials.has(c))
      materials.set(c, new T.MeshLambertMaterial({ color: c }));
    return materials.get(c);
  };
  const lit = (c) => new T.MeshBasicMaterial({ color: c });
  let zone = 0;
  function add(g, c, x, y, z, w, h, d, angle = 0, roll = 0) {
    // Keep thin window bars together across the floor. Screening their
    // individual batches produced isolated edge pixels at grazing angles.
    const windowFrame = c === "windowIron";
    const tint = typeof c==="number";
    const m = windowFrame ? mat.iron : tint ? solid : rgb(c),
      // Keep shadow casters in their original zones. A light may see
      // geometry outside the camera, including behind the player.
      casts = !lite && g === cube && (m === mat.wood || m === mat.marble || m === mat.iron),
      bucket = windowFrame && lite ? "windows" :
        !windowFrame && !casts && !m.transparent && !m.userData.windowPane ? "floor" : zone,
      key = [bucket, m.id, g.id].join("/");
    if (!batches.has(key)) batches.set(key, { m, g, windowFrame, casts, list: [], colors: [] });
    const matrix = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(0, angle, roll, "YXZ")),
      new T.Vector3(w, h, d),
    );
    batches.get(key).list.push(matrix);
    if(tint)batches.get(key).colors.push(new T.Color(c));
  }
  const box = (...args) => add(cube, ...args),
    tube = (...args) => add(round, ...args),
    orb = (...args) => add(ball, ...args);
  function surface(c, x, y, z, w, h, d, repeat = 3) {
    const g = new T.BoxGeometry(w, h, d),
      uv = g.attributes.uv;
    for (let j = 0; j < 24; j++) {
      const i = j >> 2;
      uv.setXY(
        j,
        (uv.getX(j) * (i < 2 ? d : w)) / repeat,
        (uv.getY(j) * (i === 2 || i === 3 ? d : h)) / repeat,
      );
    }
    const m = new T.Mesh(g, rgb(c));
    m.castShadow = h > 1;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  function label(text, x, y, z, w, h, a = 0, bg = "#171b1e", fg = "#f7d297") {
    const map = paint(
      (c, W, H) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.strokeStyle = fg;
        c.lineWidth = 3;
        c.strokeRect(6, 6, W - 12, H - 12);
        c.fillStyle = fg;
        c.font = "bold 78px Georgia";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(text, W / 2, H * 0.53, W - 38);
      },
      512,
      128,
    );
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    m.position.set(x, y, z);
    m.rotation.y = a;
    scene.add(m);
    return m;
  }
  const fixtures = new Map();
  function fixture(color) {
    const material = lit(color);
    fixtures.set(material, material.color.clone());
    return material;
  }
  const lamps = [],
    bulb = fixture(0xffdaa0);
  function galleryGlass(color) {
    const material = fixture(color);
    material.userData.gallery = true;
    return material;
  }
  const sconces = galleryGlass(0xffdda1),
    pendant = galleryGlass(0xffdaa0);
  function lamp(x, z, y = 2.68, glass = bulb) {
    tube("brass", x, (3.48 + y) / 2, z, 0.035, 3.48 - y, 0.035);
    tube("brass", x, y + 0.11, z, 0.52, 0.08, 0.52);
    tube(glass, x, y, z, 0.44, 0.18, 0.44);
    tube("brass", x, y - 0.11, z, 0.47, 0.045, 0.47);
    orb(glass, x, y - 0.13, z, 0.31, 0.1, 0.31);
    lamps.push([x, y - 0.28, z, 0xffba75, 22]);
  }
  function shade(x, z, w, d, height = 0.022) {
    if (!mat.shadow)
      mat.shadow = new T.MeshBasicMaterial({
        map: paint(
          (c) => {
            const g = c.createRadialGradient(256, 256, 10, 256, 256, 256);
            g.addColorStop(0, "#000000c0");
            g.addColorStop(1, "#00000000");
            c.fillStyle = g;
            c.fillRect(0, 0, 512, 512);
          },
          128 * 4,
          512,
        ),
        transparent: true,
        depthWrite: false,
      });
    box("shadow", x, height, z, w, 0.002, d);
  }
  function finish() {
    for (const { g, m, list, colors, windowFrame, casts } of batches.values()) {
      const group = new T.InstancedMesh(g, m, list.length);
      list.forEach((a, j) => group.setMatrixAt(j, a));
      if(!casts)group.userData.fixedBatch=true;
      colors.forEach((color,i)=>group.setColorAt(i,color));
      if (windowFrame || m.userData.windowPane) group.userData.keepFrame = true;
      group.receiveShadow = true;
      group.castShadow = casts;
      scene.add(group);
    }
    batches.clear();
  }
  return {
    mount: (o, x, y, z) => {
      o.position.set(x, y, z);
      scene.add(o);
    },
    lite,
    sconces,
    pendant,
    box,
    tube,
    orb,
    label,
    paint,
    lit,
    mat,
    surface,
    lamp,
    lamps,
    bulb,
    fixture,
    fixtures,
    shade,
    finish,
    rnd,
    section: () => zone++,
  };
}
