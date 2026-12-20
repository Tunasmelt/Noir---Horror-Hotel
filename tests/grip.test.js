import { mountLamp, lampRadius } from "../src/engine/pressure.js";
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { gripFrame, projectGrip } from "../src/engine/grip.js";
import { durations } from "../shared/gestures.js";
const view = (p, fov, aspect) =>
  p.clone().project(new T.PerspectiveCamera(fov, aspect, 0.01, 55));
test("grip follows changing camera FOV on desktop, ultrawide and phone", () => {
  for (const aspect of [16 / 9, 21 / 9, 393 / 820])
    for (const fov of [75, 77, 79]) {
      const a = new T.Vector3(0.151, -0.26, -1.25),
        b = projectGrip(a, fov);
      const v = view(a, fov, aspect),
        w = view(b, 58, aspect);
      assert.ok(Math.hypot(v.x - w.x, v.y - w.y) < 1e-6);
    }
});
test("the authored finger pad stays on the held edge from transfer through stow", () => {
  for (const key of ["record", "cell"])
    for (const u of [0.4, 0.5, 0.6, 0.73, 0.87]) {
      const g = gripFrame(
        {
          gesture: {
            [key]: 1,
            kind: "collect",
            remaining: durations.collect * (1 - u),
            collected: true,
          },
        },
        { contact: new T.Vector3(0.01, -0.14, -1.25) },
        16 / 9,
      );
      assert.ok(g.show);
      const anchor = g.wrist
        .clone()
        .add(g.pad.clone().applyQuaternion(g.rotation));
      assert.ok(anchor.distanceTo(g.grip) < 1e-6);
    }
});
import { loadCast, roles } from "./castFixture.js";
import { bindHands } from "../src/engine/viewRig.js";
test("all six hand rigs wrap the flashlight and follow the switch", async () => {
  for (const role of roles) {
    const { scene, bones } = await loadCast(role, "hands");
    const update = bindHands(
      scene,
      [{ g: new T.Group() }, { g: new T.Group() }],
      role,
      true,
    );
    for (const press of [0, 0.5, 1]) {
      update(1, 0.48, press);
      scene.updateMatrixWorld(true);
      for (const name of ["Index", "Middle", "Ring", "Little", "Thumb"]) {
        const thumb = name === "Thumb";
        const p = (
          thumb
            ? new T.Vector3(0.015, -0.013, 0.002)
            : new T.Vector3(0.009, -0.011, -0.002)
        ).applyMatrix4(bones[name + "3L"].matrixWorld);
        const lamp = new T.Group();
        mountLamp(lamp);
        p.sub(lamp.position).applyQuaternion(lamp.quaternion.clone().invert());
        const gap = Math.hypot(p.x, p.y) - lampRadius;
        if (!thumb)
          assert.ok(gap > 0.001 && gap < 0.01, role + " " + name + " " + gap);
        else
          assert.ok(
            p.distanceTo(new T.Vector3(0, 0.04 - press * 0.004, -0.009)) <
              0.013,
            role + " thumb " + p.toArray(),
          );
      }
    }
  }
});
test("left thumb pad reaches each cover during pickup on six skeletons", async () => {
  for (const role of roles) {
    const { scene, bones } = await loadCast(role, "hands"),
      arms = [{ g: new T.Group() }, { g: new T.Group() }];
    const pose = bindHands(scene, arms, role, true);
    for (const key of ["record", "cell"])
      for (const aspect of [16 / 9, 393 / 820])
        for (const u of [0.42, 0.6, 0.71, 0.88]) {
          const f = gripFrame(
            {
              gesture: {
                [key]: 1,
                kind: "collect",
                remaining: durations.collect * (1 - u),
                collected: true,
              },
            },
            { contact: new T.Vector3(0.01, -0.14, -1.25) },
            aspect,
            pose.pad,
          );
          arms[0].g.position.copy(f.wrist);
          arms[0].g.quaternion.copy(f.rotation);
          pose(1, f.curl, 0);
          scene.updateMatrixWorld(true);
          const p = new T.Vector3(-0.015, -0.013, 0.002).applyMatrix4(
            bones.Thumb3R.matrixWorld,
          );
          assert.ok(
            p.distanceTo(f.grip) < 0.001,
            role + " " + key + " " + p.distanceTo(f.grip),
          );
        }
  }
});
test("Full hand surfaces subdivide all six Lite meshes and keep normalized skin weights", async () => {
  for (const role of roles) {
    const hands = await Promise.all(
      ["hands", "hands-lite"].map(
        async (folder) =>
          (await loadCast(role, folder)).scene.getObjectByProperty(
            "isSkinnedMesh",
            true,
          ).geometry,
      ),
    );
    assert.equal(hands[0].index.count, 4 * hands[1].index.count);
    for (const g of hands) {
      const a = g.attributes.skinWeight;
      for (let i = 0; i < a.count; i++)
        assert.ok(
          Math.abs(a.getX(i) + a.getY(i) + a.getZ(i) + a.getW(i) - 1) < 0.00001,
        );
    }
  }
});
test("the turn follows the left thumb and keeps the support pads behind the item", async () => {
  for (const role of roles) {
    const { scene, bones } = await loadCast(role, "hands");
    const arms = [{ g: new T.Group() }, { g: new T.Group() }];
    const pose = bindHands(scene, arms, role, true);
    for (const key of ["record", "cell"])
      for (const spin of [-0.66, 0, 0.66]) {
        const f = gripFrame(
          {
            gesture: {
              kind: "collect",
              collected: true,
              [key]: 1,
              remaining: durations.collect * 0.29,
            },
          },
          {
            contact: new T.Vector3(0, 0, -1),
            inspection: { mix: 1, spin, tip: 0.12 },
          },
          16 / 9,
          pose.pad,
        );
        arms[0].g.position.copy(f.wrist);
        arms[0].g.quaternion.copy(f.rotation);
        pose(1, f.curl, 0, 0, f.item);
        scene.updateMatrixWorld(true);
        const pad = new T.Vector3(-0.015, -0.013, 0.002).applyMatrix4(
          bones.Thumb3R.matrixWorld,
        );
        assert.ok(pad.distanceTo(f.grip) < 0.001, role);
        for (const name of ["Index", "Middle"]) {
          const pos = new T.Vector3(-0.009, -0.011, -0.002).applyMatrix4(
            bones[name + "3R"].matrixWorld,
          );
          pos.sub(f.center).applyQuaternion(f.turn.clone().invert());
          assert.ok(pos.z < 0, role + " " + name + " " + key);
        }
      }
  }
});
test("the thumb and middle pad oppose each other across the moving drawer pull", async () => {
  for (const role of roles)
    for (const tier of ["hands", "hands-lite"]) {
      const { scene, bones } = await loadCast(role, tier),
        arms = [{ g: new T.Group() }, { g: new T.Group() }],
        pose = bindHands(scene, arms, role, true);
      for (const progress of [0.34, 0.46, 0.59, 0.6]) {
        const f = gripFrame(
          {
            gesture: {
              kind: "search",
              fixture: "drawer0",
              remaining: 0.82 * (1 - progress),
            },
          },
          { contact: new T.Vector3(0.05, -0.12, -1.3 + progress * 0.3) },
          1.78,
          pose.pad,
          pose.index,
          pose.wrap,
        );
        arms[0].g.position.copy(f.wrist);
        arms[0].g.quaternion.copy(f.rotation);
        pose(1, f.curl, 0, 0, undefined, f);
        scene.updateMatrixWorld(true);
        const thumb = new T.Vector3(-0.015, -0.013, 0.002)
          .applyMatrix4(bones.Thumb3R.matrixWorld)
          .sub(f.grip);
        const middle = new T.Vector3(-0.009, -0.011, -0.002)
          .applyMatrix4(bones.Middle3R.matrixWorld)
          .sub(f.grip);
        assert.ok(
          thumb.z > 0.009 &&
            middle.z < -0.009 &&
            thumb.clone().add(middle).length() <
              (progress <= 0.59 ? 0.00001 : 0.002) &&
            Math.abs(thumb.y) < 0.009,
          role +
            " " +
            thumb.toArray() +
            " " +
            middle.toArray() +
            " " +
            thumb.clone().add(middle).length(),
        );
      }
    }
});
