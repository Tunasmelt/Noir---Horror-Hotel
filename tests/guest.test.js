import test from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import { guests } from "../shared/guests.js";
import { hiding, blocked, visible } from "../shared/world.js";
import { conceal } from "../shared/conceal.js";
import { views } from "../src/views.js";
import { aimPoint, fixtureFraction } from "../shared/props.js";
import { readFileSync } from "node:fs";
const survey = JSON.parse(readFileSync("assets/scene-inventory.json", "utf8"));
for (const [index, name] of ["Heron", "Swift"].entries()) {
  const desk = guests[index + 2],
    spot = index + 4,
    id = "drawer" + (index + 2);
  function enter(p, kind) {
    const [, x, z, yaw, pitch] = views.find(
      ([label]) => label === name + " " + kind,
    );
    Object.assign(p, { x, z, yaw, pitch });
  }
  test(
    name + " desk leaves space beside luggage and across the rescue lane",
    () => {
      const s = start([0, 1]);
      const row = survey.instances.find(
        ([room, n]) => room === "Room " + desk.number && n.includes("case"),
      );
      assert.ok(Math.abs(row[3] - desk.x) > 1.025 + row[6] / 2 + 0.08);
      for (let x = desk.x - 1; x < desk.x + 1; x += 0.1)
        for (const z of [-19.89, -19.14]) assert.ok(!blocked(s, x, z));
    },
  );
  test(
    name + " drawer has one reader at contact and a moving brass pull",
    () => {
      const s = start([0, 1, 2]),
        [, a, b] = s.players;
      for (const p of [a, b]) {
        enter(p, "drawer");
        assert.ok(!blocked(s, p.x, p.z));
        assert.equal(action(s, p)[0], "Search drawers");
        action(s, p)[1]();
      }
      const before = aimPoint(s, a);
      assert.ok(Math.abs(before.x - (desk.x - 0.46)) < 0.0001);
      resolve(s, 0.24);
      assert.ok(!s.fixtures?.[id]);
      resolve(s, 0.23);
      assert.ok(a.note.includes(desk.clue) && !b.note && !b.gesture);
      assert.ok(aimPoint(s, a).z > before.z);
      resolve(s, 3);
      assert.equal(fixtureFraction(s, id), 0);
      assert.deepEqual(s.found, []);
      action(s, b)[1]();
      b.yaw = Math.PI;
      resolve(s, 0.35);
      assert.ok(!s.fixtures?.[id] && !b.note);
    },
  );
  test(
    name + " bed looks outward and releases the player to a clear lane",
    () => {
      const s = start([0, 1, 2]),
        [, p, q] = s.players;
      enter(p, "bed");
      enter(q, "bed");
      action(s, p)[1]();
      resolve(s, 1.1);
      assert.equal(p.hidden, spot);
      assert.ok(!action(s, q));
      const h = hiding[spot],
        camera = conceal()(p, p.yaw, p.pitch, 0.04, true);
      assert.ok((h.x - camera.x) * h.exit > 0.6);
      assert.ok(-Math.sin(camera.yaw) * h.exit > 0.99);
      const prior = { x: p.x, z: p.z };
      action(s, p)[1]();
      resolve(s, 1.1);
      assert.ok(!blocked(s, p.x, p.z) && visible(s, prior, p));
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 0.6);
    },
  );
}
