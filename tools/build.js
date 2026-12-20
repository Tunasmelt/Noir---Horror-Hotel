import { ground } from "./cast/contact.js";
import { props } from "./cast/props.js";
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { writeFile } from "node:fs/promises";
import { morph } from "./cast/source.js";
import { rig } from "./cast/rig.js";
import { meshes, embed } from "./cast/mesh.js";
import { cast, outfit } from "./cast/outfits.js";
import { capture } from "./retarget.js";
globalThis.FileReader = class {
  async readAsArrayBuffer(b) {
    this.result = await b.arrayBuffer();
    this.onloadend();
  }
};
for (const [i, [name, changes]] of cast.entries()) {
  if (process.argv[2] && process.argv[2] !== name) continue;
  const v = morph(changes),
    r = rig(v, i),
    m = meshes(v, r);
  outfit(m, r, i);
  props(m, r, i);
  const { bones } = r,
    hips = bones[0],
    body = bones[r.indices.Spine],
    head = bones[r.indices.Head];
  const root = new T.Scene();
  root.add(hips);
  const skeleton = new T.Skeleton(bones);
  for (const mesh of m.list) {
    root.add(mesh);
    mesh.bind(skeleton);
  }
  const clips = [];
  for (const [mode, duration, stride, bend] of [
    ["Idle", 3, 0, 0],
    ["Walk", 0.78, 0.59, 0],
    ["Sprint", 0.54, 0.98, 0],
    ["Crouch", 2.6, 0, 1],
    ["Sneak", 1, 0.46, 1],
    ["Captured", 2, 0, 1.4],
  ]) {
    if (mode === "Walk" || mode === "Sprint") {
      clips.push(capture(mode, bones, i));
      continue;
    }
    const tracks = [],
      times = Array.from({ length: 25 }, (_, j) => (duration * j) / 24);
    for (const b of bones) {
      const rot = [],
        offset = [];
      for (let j = 0; j < 25; j++) {
        const t = (j * Math.PI) / 12,
          s = b.name.endsWith("L") ? -1 : 1,
          f = Math.sin(t) * s,
          raise = Math.max(0, Math.cos(t) * s);
        const run = mode === "Sprint",
          down = mode === "Captured";
        let x = 0,
          y = 0,
          z = 0;
        if (b === hips) {
          // Ground the supporting foot using the two segment lengths.
          const heights = [1, -1].map((side) => {
            const lift =
              stride * Math.max(0, Math.cos(t) * side) * (run ? 1.32 : 0.64);
            const upper =
              -bend * 0.8 - stride * Math.sin(t) * side - lift * 0.44;
            return (
              0.409 * Math.cos(upper) +
              0.39 * Math.cos(upper + 1.6 * bend + lift) +
              0.111
            );
          });
          offset.push(0, Math.max(...heights), 0);
        }
        if (b === body) {
          x = down
            ? 0.89 + 0.03 * Math.sin(t)
            : 0.035 +
              (i === 3 ? 0.125 : 0) +
              bend * 0.33 +
              (run ? 0.29 : 0) +
              0.022 * Math.sin(t);
          y = 0.13 * stride * Math.sin(t);
        }
        if (b === head) {
          x = -bend * 0.18 + 0.05 * Math.cos(t);
          y = 0.14 * Math.sin(t);
          z = i ? 0 : 0.13 * Math.sin(t);
        }
        const knee = stride * raise * (run ? 1.32 : 0.64);
        if (b.name.startsWith("Thigh"))
          x = -bend * 0.8 - stride * f - knee * 0.44;
        if (b.name.startsWith("Shin")) x = bend * 1.6 + knee;
        if (b.name.startsWith("Foot"))
          x = -bend * 0.8 + stride * f - knee * 0.56;
        if (b.name.startsWith("Arm")) {
          x =
            f * stride * (i === 0 && !run ? 0.15 : 0.84) -
            bend * 0.38 +
            (run ? 0.2 : 0);
          z = s * 0.018;
        }
        if (b.name.startsWith("Forearm"))
          x = down ? -1.38 : run ? -1.12 : -0.15 - 0.18 * stride - 0.3 * bend;
        if (b.name.startsWith("Clavicle")) z = s * 0.016 * Math.sin(t);
        if (b.name === "Chest") x = 0.012 * Math.sin(t);
        if (b.name === "Neck") y = 0.022 * Math.cos(t);
        if (b.name.startsWith("Eye")) y = 0.055 * Math.sin(2 * t);
        if (/^Index|^Middle|^Little|^Ring/.test(b.name))
          z = -s * (0.19 + 0.035 * Math.sin(t) + 0.13 * bend);
        if (b.name === "Jaw") x = 0.02 * (1 + Math.sin(t));
        if (mode === "Idle") {
          const lead = [1, -1, 1, -1, 1, -1][i];
          if (b === hips) y = lead * 0.1;
          if (b.name.startsWith("Thigh")) {
            x = lead * s * 0.092;
            z = s * 0.038;
          }
          if (b.name.startsWith("Foot")) {
            x = -lead * s * 0.092;
            y = s * 0.16;
          }
          if (b === body) y = -lead * 0.16;
          if (b.name.startsWith("Arm"))
            x += s * lead * 0.105 + 0.027 * Math.sin(t + 0.3);
          if (b.name.startsWith("Forearm")) x -= s === lead ? 0.08 : 0.24;
          if (b.name === "Neck") x += i === 0 ? 0.135 : 0.045;
        }
        rot.push(
          ...new T.Quaternion().setFromEuler(new T.Euler(x, y, z)).toArray(),
        );
      }
      tracks.push(
        new T.QuaternionKeyframeTrack(b.name + ".quaternion", times, rot),
      );
      if (offset.length)
        tracks.push(new T.VectorKeyframeTrack("Hips.position", times, offset));
    }
    clips.push(new T.AnimationClip(mode, duration, tracks));
  }

  for (const clip of clips)
    ground(
      clip,
      root,
      m.list.find((o) => o.name === "Footwear"),
    );
  const data = await new GLTFExporter().parseAsync(root, {
    binary: true,
    animations: clips,
  });
  const out = embed(data, m.textures);
  await writeFile("public/models/" + name + ".glb", out);
  console.log(
    name,
    bones.length,
    m.list.reduce((a, b) => a + b.geometry.index.count / 3, 0),
    out.length,
  );
}
