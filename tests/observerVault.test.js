import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { start } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { landing, arc, reserved } from "../shared/vault.js";
import { snapshots } from "../shared/snapshots.js";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { vaultSurface, handPlant } from "../src/engine/vaultContact.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";

const lanes = [
  [0, -6.5, 0.43],
  [9.75, 5.6, 0.7],
];
function setup(x, z, half, side, gap, fast) {
  const s = start([0, 1, 2]),
    [eye, p, blocker] = s.players;
  Object.assign(eye, { x: x - 3, z });
  Object.assign(blocker, { x: x + 3, z });
  Object.assign(p, {
    x,
    z: z + side * (half + gap),
    yaw: side === 1 ? 0 : Math.PI,
    boost: fast ? 1 : 0,
  });
  const input = {
    yaw: p.yaw,
    x: 0,
    z: fast ? -1 : 0,
    run: fast,
    light: true,
    vault: true,
  };
  return { s, p, eye, blocker, input };
}
test("both lanes reject occupied landings, reserve once and recover the observer lamp", () => {
  for (const [x, z, half] of lanes)
    for (const side of [-1, 1])
      for (const fast of [true, false]) {
        const { s, p, eye, blocker, input } = setup(
          x,
          z,
          half,
          side,
          0.6,
          fast,
        );
        const dest = landing(s, p);
        assert.ok(Number.isFinite(dest));
        Object.assign(blocker, { x, z: dest });
        assert.equal(landing(s, p), undefined);
        move(s, p, { ...input, z: 0 }, 0.04);
        assert.ok(!p.vault);
        assert.equal(p.energy, 100);
        blocker.x += 2;
        p.boost = fast ? 1 : 0;
        const history = snapshots();
        let raised = false,
          restored = false;
        for (let i = -4; i < 30; i++) {
          if (i >= 0)
            move(s, p, i ? { ...input, z: 0, vault: false } : input, 0.04);
          if (p.vault) {
            assert.equal(p.vault.fast, fast);
            assert.ok(reserved(s, blocker, x, dest));
          }
          const at = i * 40 + (i % 3) * 6;
          const packet = structuredClone(s);
          history.push(packet, at);
          const remote = history.read(at + 8, packet, eye.id).players[1];
          if (remote.vault) {
            assert.ok(!restored);
            raised = true;
          } else if (raised) restored = true;
          if (!remote.vault) assert.ok(remote.light);
        }
        assert.ok(restored);
        assert.equal(p.landings, 1);
        assert.equal(p.z, dest);
        assert.ok(!reserved(s, blocker, x, dest));
      }
});
test("vault contacts and clearance across both lanes, directions, speeds, rigs and detail levels", async () => {
  let gap = 0,
    sole = 10,
    head = 0,
    shoeSamples = 0,
    paths = 0,
    issue;
  const point = new Vector3();
  for (const lite of [true, false])
    for (const role of roles) {
      const rig = await loadCast(role, lite ? "lite" : "models"),
        actor = animateCast(role, rig, lite),
        lamp = fieldLamp(actor.scene);
      const shoe = actor.scene.getObjectByName("Footwear");
      const bone = (n) => rig.bones[n].getWorldPosition(new Vector3());
      for (const [x, z, half] of lanes)
        for (const side of [-1, 1])
          for (const fast of [true, false])
            for (const clearance of [0.33, 0.6, 0.94]) {
              const { p, s, input } = setup(x, z, half, side, clearance, fast);
              p.role = role;
              actor.scene.rotation.y = p.yaw + Math.PI;
              actor.scene.position.set(x, 0, p.z);
              actor.play("Idle", 0.04, p, null, lite);
              const dt = (fast ? 0.56 : 0.74) / 40;
              paths++;
              for (let i = 1; i <= 40; i++) {
                move(s, p, { ...input, vault: i === 1 }, dt);
                actor.scene.position.set(x, 1.29 * arc(p), p.z);
                actor.play(p.motion, dt, p, null, lite);
                lamp(p, dt, lite, s);
                assert.equal(
                  actor.scene.getObjectByName("Field lamp").visible,
                  !p.vault,
                );
                if (!p.vault) {
                  assert.ok(bone("FootR").y > 0.09);
                  continue;
                }
                const surface = vaultSurface(p.vault);
                head = Math.max(head, bone("Head").y);
                if (i >= 11 && i <= 16)
                  for (const k of ["R", "L"]) {
                    const d = bone("Middle2" + k).distanceTo(handPlant(p, k));
                    if (d > gap) {
                      gap = d;
                      issue = [role, side, z, clearance, i, k];
                    }
                  }
                if (shoe && clearance === 0.33 && fast) {
                  actor.scene.updateMatrixWorld(true);
                  for (
                    let j = 0;
                    j < shoe.geometry.attributes.position.count;
                    j += 3
                  ) {
                    shoe.getVertexPosition(j, point);
                    shoe.localToWorld(point);
                    if (Math.abs(point.z - z) <= surface.half) {
                      sole = Math.min(sole, point.y - surface.top);
                      shoeSamples++;
                    }
                  }
                }
              }
              assert.equal(p.landings, 1);
            }
    }
  console.log({ gap, issue, sole, head, shoeSamples, paths });
  assert.ok(shoeSamples > 0 && gap < 0.04 && sole > 0.01 && head < 2.37);
});
