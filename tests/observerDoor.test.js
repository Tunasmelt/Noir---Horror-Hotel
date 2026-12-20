import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadCast, roles } from "./castFixture.js";
import { observerGesture, animateCast } from "../src/engine/actors.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";
import { start, action, resolve } from "../shared/match.js";
import { snapshots } from "../shared/snapshots.js";
import { aimPoint, doors } from "../shared/props.js";
import { blocked, visible } from "../shared/world.js";
test("all remote rigs plant at the lever, clear the torch and press the return", async () => {
  let grip = 0,
    press = 0,
    rear = 0,
    lead = 0,
    blockedCount = 0,
    count = 0;
  for (const role of roles)
    for (const lite of [true, false]) {
      const cast = await loadCast(role, lite ? "lite" : "models"),
        actor = animateCast(role, cast, lite),
        lamp = fieldLamp(actor.scene);
      const pos = (name) => cast.bones[name].getWorldPosition(new T.Vector3());
      for (const [i, [x, z]] of doors.entries())
        for (const side of [-1, 1]) {
          const s = start([1, 2]),
            [h, p] = s.players;
          Object.assign(h, { x: -9, z: 5 });
          Object.assign(p, {
            x: x + side * 1.06,
            z: z + (i === 2 ? -0.52 : 0.52),
            role,
            light: true,
            pitch: -0.34,
            yaw: (side * Math.PI) / 2,
          });
          actor.scene.position.set(p.x, 0, p.z);
          actor.scene.rotation.y = p.yaw + Math.PI;
          let back, front;
          for (let j = -3; j < 40; j++) {
            if (j === 0 || j === 20) action(s, p)[1]();
            const pt = aimPoint(s, p);
            const q = pt
              ? {
                  ...p,
                  gesture: {
                    ...p.gesture,
                    anchor: p.gesture.target,
                    target: pt,
                  },
                }
              : p;
            actor.play("Idle", 0.04, q, null, lite);
            const torch = lamp(q, 0.04, lite, s);
            const lens = torch
              .getWorldPosition(new T.Vector3())
              .addScaledVector(
                torch.getWorldDirection(new T.Vector3()),
                0.17 * actor.scene.scale.x,
              );
            if (blocked(s, lens.x, lens.z, 0.012) || !visible(s, q, lens))
              blockedCount++;
            if (j === -1) {
              back = pos("FootL");
              front = pos("FootR");
            }
            if (j < 0) continue;
            rear = Math.max(rear, back.distanceTo(pos("FootL")));
            lead = Math.max(lead, front.distanceTo(pos("FootR")));
            if (j === 7 || j === 27) {
              const gap = pos(j === 7 ? "Middle2R" : "Index3R").distanceTo(pt);
              if (j === 7) grip = Math.max(grip, gap);
              else press = Math.max(press, gap);
              count++;
            }
            resolve(s, 0.04);
          }
        }
    }
  console.log({ count, grip, press, rear, lead, blockedCount });
  assert.equal(count, 192);
  assert.ok(grip < 0.02 && press < 0.02 && rear < 0.01 && lead < 0.18);
  assert.equal(blockedCount, 0);
});
test("delayed observers keep door motion, fingers and interruptions on one packet", () => {
  for (const delay of [0, 40, 80, 120]) {
    const s = start([1, 2]),
      [eye, p] = s.players;
    Object.assign(p, { x: 2.94, z: 5.52 });
    const history = snapshots();
    for (let i = 0; i < 65; i++) {
      if ([4, 27, 50].includes(i)) action(s, p)[1]();
      if (i === 53) p.x = 1;
      const packet = structuredClone(s);
      const arrival = i * 40 + delay + (delay ? ((i * 13) % 25) - 12 : 0);
      history.push(packet, arrival);
      const shown = history.read(arrival + 8, packet, eye.id);
      const q = shown.players[1];
      assert.deepEqual(aimPoint(shown, q), aimPoint(s, p));
      assert.equal(q.gesture?.remaining, p.gesture?.remaining);
      if (i === 11 || i === 12) {
        const pose = observerGesture({
          ...q,
          gesture: {
            ...q.gesture,
            anchor: q.gesture.target,
            target: aimPoint(shown, q),
          },
        });
        assert.equal(pose.grip, i === 11 ? 1 : 0);
      }
      if (i === 54) assert.equal(q.gesture, undefined);
      resolve(s, 0.04);
    }
  }
});
