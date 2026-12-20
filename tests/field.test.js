import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { start } from "../shared/match.js";
import { lit, lamp } from "../shared/battery.js";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";
import { observerLight } from "../src/engine/observerLight.js";
import { lampRadius } from "../src/engine/pressure.js";
test("every Full and Lite observer rig wraps the same barrel and tracks pitch, yaw and charge", async () => {
  for (const role of roles)
    for (const lite of [false, true]) {
      const cast = await loadCast(role, lite ? "lite" : "models"),
        a = animateCast(role, cast, lite),
        sync = fieldLamp(a.scene);
      for (const [yaw, pitch] of [
        [0, -0.3],
        [1.63, 0.62],
        [-2.45, -1.08],
      ]) {
        const p = {
          role,
          x: 0,
          z: 0,
          yaw,
          pitch,
          light: true,
          motion: "Idle",
          stride: 0,
          battery: 100,
        };
        a.scene.rotation.y = Math.PI + yaw;
        a.play("Idle", 0.04, p);
        const torch = sync(p, 0.04, true);
        a.scene.updateMatrixWorld(true);
        const forward = new T.Vector3(
          -Math.cos(pitch) * Math.sin(yaw),
          Math.sin(pitch),
          -Math.cos(pitch) * Math.cos(yaw),
        );
        assert.ok(
          torch.getWorldDirection(new T.Vector3()).distanceTo(forward) < 1e-5,
        );
        for (const name of ["Thumb", "Index", "Middle", "Ring", "Little"]) {
          const v = new T.Vector3(
            ...(name === "Thumb"
              ? [0.015, -0.013, 0.002]
              : [0.009, -0.011, -0.002]),
          ).applyMatrix4(cast.bones[name + "3L"].matrixWorld);
          const pos = torch.worldToLocal(v);
          const radius = Math.hypot(pos.x, pos.y);
          assert.ok(
            radius >= lampRadius - 0.001 &&
              radius <= (name === "Thumb" ? 0.045 : 0.036),
            role + " " + name + " radius " + radius,
          );
        }
        const glass = torch.getObjectByName("Lamp lens").material,
          high = glass.emissiveIntensity;
        sync({ ...p, battery: 5 });
        assert.ok(
          glass.emissiveIntensity > 0 && glass.emissiveIntensity < high,
        );
        sync({ ...p, battery: 0 });
        assert.equal(glass.emissiveIntensity, 0);
      }
    }
});
test("local and remote stowed lamps draw no power and cannot project", () => {
  for (const state of [
    { vault: {} },
    { caught: true },
    { camera: true },
    { out: true },
    { hidden: 0 },
    { motion: "Crawl" },
    { motion: "Prone" },
    { gesture: { kind: "assist" } },
  ]) {
    const player = { light: true, battery: 65, ...state };
    assert.equal(lit(player), false);
    lamp(player, true, 1);
    assert.equal(player.light, false);
    assert.equal(player.battery, 65);
  }
});
test("five independent pools, Lite handover, closed doors and a source behind a door", () => {
  const s = start([0, 1, 2, 3, 4, 5]),
    [p, ...actors] = s.players;
  const scene = new T.Scene(),
    cast = new Map(),
    update = observerLight(scene, 5);
  Object.assign(p, { x: 0, z: 7 });
  for (const [i, q] of actors.entries()) {
    Object.assign(q, { x: i - 2, z: 3, light: true });
    const torch = new T.Group();
    torch.position.set(q.x, 1, q.z);
    scene.add(torch);
    cast.set(q.role, { litLamp: torch });
  }
  const selected = () => {
    update(s, p, cast);
    return scene.children
      .filter((o) => o.isSpotLight && o.intensity > 0)
      .map((o) => o.userData.owner)
      .sort();
  };
  assert.deepEqual(selected(), [1, 2, 3, 4, 5]);
  actors[2].battery = 0;
  actors[3].camera = true;
  actors[4].hidden = 0;
  assert.deepEqual(selected(), [1, 2]);
  const lite = new T.Scene(),
    nearest = observerLight(lite, 1, true);
  assert.equal(nearest(s, p, cast), 2);
  actors[1].light = false;
  assert.equal(nearest(s, p, cast), 1);
  const q = actors[0],
    torch = cast.get(q.role).litLamp;
  Object.assign(p, { x: -2, z: 5 });
  Object.assign(q, { x: -5, z: 5 });
  torch.position.set(q.x, 1, q.z);
  assert.deepEqual(selected(), []);
  s.open[1] = true;
  assert.deepEqual(selected(), [1]);
  s.open[1] = false;
  q.x = -3.5;
  assert.deepEqual(selected(), []);
  torch.position.x = q.x;
  assert.deepEqual(selected(), [1]);
  assert.equal(nearest(s, p, cast, { x: 5, z: 5 }), undefined);
});
