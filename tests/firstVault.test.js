import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadCast, roles } from "./castFixture.js";
import { bindHands } from "../src/engine/viewRig.js";
import { handPlant } from "../src/engine/vaultContact.js";
import { vaultView, vaultHands, braceHands } from "../src/engine/firstVault.js";
import { flashlight } from "../src/engine/flashlight.js";
import { vaultPose } from "../shared/vault.js";
import { ease } from "../shared/props.js";
import { start } from "../shared/match.js";
import { move } from "../shared/movement.js";

test("both hand joints track visible support points across rigs and camera shapes", async () => {
  let count = 0,
    maxPixels = 0;
  for (const role of roles)
    for (const folder of ["hands", "hands-lite"]) {
      const { scene, bones } = await loadCast(role, folder);
      const arms = [{ g: new T.Group() }, { g: new T.Group() }];
      const update = bindHands(scene, arms, role, true);
      for (const [width, height] of [
        [1920, 1080],
        [393, 820],
      ])
        for (const reduced of [true, false])
          for (const [x, z, half] of [
            [0, -6.5, 0.43],
            [9.75, 5.6, 0.7],
          ])
            for (const side of [1, -1]) {
              const aspect = width / height;
              const world = new T.PerspectiveCamera(75, aspect, 0.01, 60),
                view = new T.PerspectiveCamera(58, aspect, 0.01, 3);
              for (const t of [0.27, 0.33, 0.39])
                for (const turn of [0, 0.23, -0.23]) {
                  const v = {
                    from: z + side * (half + 0.61),
                    to: z - side * (half + 0.53),
                    t,
                  };
                  const p = {
                    x,
                    z: T.MathUtils.lerp(v.from, v.to, ease(0.08, 0.92, t)),
                    vault: v,
                  };
                  const camera = vaultView(
                    p,
                    vaultPose(p, reduced),
                    -0.46,
                    reduced,
                  );
                  world.position.set(x, 1.62 + camera.rise, p.z);
                  world.rotation.set(
                    camera.pitch,
                    (side > 0 ? 0 : Math.PI) + turn,
                    0,
                    "YXZ",
                  );
                  world.updateMatrixWorld();
                  const h = vaultHands(p, world);
                  const frame = braceHands(
                    h,
                    arms[0].g,
                    arms[1].g,
                    update.plant,
                    aspect,
                  );
                  update(h.load, 0, 0, 0, undefined, frame);
                  for (const k of ["R", "L"]) {
                    const expected = handPlant(p, k).project(world);
                    const pad = bones["Middle2" + k]
                      .getWorldPosition(new T.Vector3())
                      .project(view);
                    assert.ok(Number.isFinite(pad.x + pad.y));
                    if (Math.abs(expected.x) > 1 || Math.abs(expected.y) > 1)
                      continue;
                    count++;
                    maxPixels = Math.max(
                      maxPixels,
                      Math.hypot(
                        ((pad.x - expected.x) * width) / 2,
                        ((pad.y - expected.y) * height) / 2,
                      ),
                    );
                  }
                  arms[0].g.position.set(0, 0, 0);
                  arms[1].g.position.set(0, 0, 0);
                }
            }
    }
  console.log({ count, maxPixels });
  assert.ok(count > 2000 && maxPixels < 1);
});
test("landing settles once, preserves aim and never clicks the switch on automatic recovery", () => {
  for (const reduced of [false, true])
    for (const fast of [false, true])
      for (const on of [false, true]) {
        const s = start([1, 2]),
          p = s.players[1];
        s.players[0].x = -3;
        Object.assign(p, {
          x: 0,
          z: -5.45,
          yaw: 0,
          pitch: -0.46,
          light: on,
          boost: fast ? 1 : 0,
        });
        const aim = flashlight(),
          pose = { bob: 0, sway: 0 };
        aim(p, 0, p.pitch, 0.02, pose, reduced);
        let peak = 0,
          dip = 0;
        for (let i = 0; i < 60; i++) {
          move(
            s,
            p,
            {
              yaw: 0,
              pitch: -0.46,
              x: 0,
              z: fast && !i ? -1 : 0,
              run: fast,
              light: on,
              vault: !i,
            },
            0.02,
          );
          const j = vaultView(p, vaultPose(p, reduced), p.pitch, reduced);
          const lamp = aim(p, p.yaw, p.pitch, 0.02, pose, reduced);
          assert.equal(lamp.on, on && !p.vault);
          assert.equal(lamp.press, 0);
          assert.equal(p.pitch, -0.46);
          if (reduced) assert.equal(j.pitch, p.pitch);
          peak = Math.max(peak, j.rise);
          dip = Math.min(dip, j.rise);
        }
        assert.equal(p.landings, 1);
        assert.ok(Math.abs(peak - (reduced ? 0.35 : 0.49)) < 0.001);
        assert.ok(Math.abs(dip - (reduced ? 0 : -0.052)) < 0.001);
        p.light = !on;
        if (!reduced) assert.ok(aim(p, 0, 0, 0.08, pose).press > 0);
      }
});
