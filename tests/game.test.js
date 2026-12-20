import test from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { items, terminal, exits } from "../shared/world.js";
test("diagonals and sprint exhaustion", () => {
  const s = start([1, 2]),
    p = s.players[1];
  Object.assign(p, { x: 0, z: 5 });
  move(s, p, { x: 1, z: 1, yaw: 0 }, 0.1);
  assert.ok(Math.abs(Math.hypot(p.x, p.z - 5) - 0.33) < 1e-6);
  // Keep the runner in open space for five seconds of actual travel.
  for (let i = 0; i < 125; i++) {
    move(s, p, { x: 0, z: i % 50 < 25 ? -1 : 1, yaw: 0, run: true }, 0.04);
  }
  assert.ok(p.energy < 1);
});
test("closed door prevents capture and movement until opened", () => {
  const s = start([1, 2]),
    [h, p] = s.players;
  Object.assign(h, { x: 3.4, z: 5 });
  Object.assign(p, { x: 4.6, z: 5 });
  const k = { x: 1, z: 0, yaw: 0 };
  for (let i = 0; i < 10; i++) move(s, h, k, 0.04);
  assert.ok(h.x < 4);
  assert.equal(action(s, h)[0], "Open door");
  action(s, h)[1]();
  assert.notEqual(action(s, h)?.[0], "Capture");
  resolve(s, 0.22);
  assert.notEqual(action(s, h)?.[0], "Capture");
  p.z = 6.8;
  resolve(s, 0.7);
  p.z = 5;
  h.yaw = -Math.PI / 2;
  assert.equal(action(s, h)[0], "Capture");
  action(s, h)[1]();
  resolve(s, 0.04);
  assert.ok(!s.end);
  resolve(s, 0.3);
  assert.ok(s.end);
});
test("rescue, evidence and majority escape", () => {
  const s = start([1, 2, 3, 4, 5, 6]),
    [, p, q, r] = s.players;
  q.caught = true;
  p.yaw = -Math.PI / 2;
  action(s, p)[1]();
  resolve(s, 0.88);
  p.yaw = 0;
  assert.equal(q.caught, false);
  const interact = (p, t) => {
    Object.assign(p, t);
    action(s, p)[1]();
    resolve(s, 0.85);
  };
  for (const t of items.slice(0, 3)) interact(p, t);
  interact(p, terminal);
  assert.ok(s.sent);
  for (const a of [p, q]) interact(a, exits[0]);
  resolve(s, 0.04);
  assert.ok(!s.end);
  interact(r, exits[1]);
  resolve(s, 0.04);
  assert.equal(s.end, "Investigators escaped");
});
test("timeout", () => {
  const s = start([1, 2]);
  resolve(s, 901);
  assert.equal(s.end, "The Silencer wins");
});
import { readFile } from "node:fs/promises";
import { Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
test("each assigned role loads with a skeleton and animation tracks", async () => {
  const roles = start([1, 2, 3, 4, 5, 6]).players.map((p) => p.role);
  assert.equal(new Set(roles).size, 6);
  for (const name of roles) {
    const buf = await readFile("public/models/" + name + ".glb");
    const { scene, animations } = await new GLTFLoader()
      .register((parser) => ({
        name: "headless-texture",
        async loadTexture(index) {
          const image = parser.json.images[parser.json.textures[index].source];
          const bytes = await parser.getDependency(
            "bufferView",
            image.bufferView,
          );
          assert.equal(Buffer.from(bytes).subarray(1, 4).toString(), "PNG");
          return new Texture();
        },
      }))
      .parseAsync(new Uint8Array(buf).buffer, "");
    const mesh = scene.getObjectByProperty("isSkinnedMesh", true);
    assert.equal(mesh.skeleton.bones.length, 55);
    const weighted = new Set(),
      skeleton = mesh.skeleton;
    assert.equal(new Set(skeleton.bones.map((b) => b.name)).size, 55);
    for (const side of ["L", "R"]) {
      for (const digit of ["Thumb", "Index", "Middle", "Ring", "Little"]) {
        let parent = "Hand" + side;
        for (let joint = 1; joint <= 3; joint++) {
          const key = digit + joint + side;
          assert.equal(scene.getObjectByName(key).parent.name, parent);
          parent = key;
        }
      }
    }
    scene.traverse((piece) => {
      if (!piece.isSkinnedMesh) return;
      const {
        skinWeight: w,
        skinIndex: ix,
        position,
        normal,
        uv,
      } = piece.geometry.attributes;
      assert.equal(uv.count, position.count);
      assert.ok(
        position.array.every(Number.isFinite) &&
          normal.array.every(Number.isFinite),
      );
      for (let k = 0; k < w.array.length; k += 4) {
        let sum = 0;
        for (let l = k; l < k + 4; l++) {
          const val = w.array[l];
          assert.ok(val >= 0 && val <= 1 && ix.array[l] < 55);
          sum += val;
          if (val > 0.001) weighted.add(ix.array[l]);
        }
        assert.ok(Math.abs(sum - 1) < 0.0001);
      }
    });
    assert.equal(weighted.size, 55);
    assert.ok(scene.getObjectByName("Footwear").material.map);
    assert.ok(
      scene.getObjectByName(name === "Silencer" ? "Porcelain" : "Skin"),
    );
    const a = mesh.geometry.attributes;
    let mixed = 0;
    for (let j = 0; j < a.skinWeight.count; j++) {
      const x = a.skinWeight.getX(j),
        y = a.skinWeight.getY(j);

      if (x > 0 && y > 0) mixed++;
    }
    assert.ok(mixed > 100);
    assert.ok(a.uv.count === a.position.count);

    for (const clip of animations.slice(1, 3)) {
      for (const track of clip.tracks) {
        const size = track.getValueSize();
        for (let j = 0; j < size; j++)
          assert.ok(
            Math.abs(
              track.values[j] - track.values[track.values.length - size + j],
            ) < 0.001,
          );
      }
    }
    assert.deepEqual(
      animations.map((a) => a.name),
      ["Idle", "Walk", "Sprint", "Crouch", "Sneak", "Captured"],
    );
    for (const a of animations)
      for (const track of a.tracks) {
        assert.ok(scene.getObjectByName(track.name.split(".")[0]));
        assert.ok(track.values.every(Number.isFinite));
      }
  }
});
test("motion tracks movement, stamina and crouching", () => {
  const state = start([1, 2]),
    player = state.players[1];
  for (const [x, run, low, expected] of [
    [0, false, false, "Idle"],
    [1, false, false, "Walk"],
    [1, true, false, "Sprint"],
    [0, false, true, "Crouch"],
    [1, true, true, "Sneak"],
  ]) {
    move(state, player, { x, z: 0, yaw: 0, run, low }, 0.04);
    assert.equal(player.motion, expected);
  }
});
