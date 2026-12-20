import test from "node:test";
import assert from "node:assert/strict";
import { northGates, locked, northRooms } from "../shared/north.js";
import { blocked, place, visible } from "../shared/world.js";
import { start, action } from "../shared/match.js";
import { move } from "../shared/movement.js";
import { views } from "../src/views.js";
import { floorAt } from "../shared/floor.js";
test("eleven thresholds are passable and visible both ways, flanked by real walls", () => {
  const s = start([1, 2]),
    p = s.players[1];
  assert.equal(northGates.length, 11);
  for (const { x, z, side } of northGates) {
    const point = (d) => ({ x: x + (side ? d : 0), z: z + (side ? 0 : d) });
    for (const sign of [-1, 1]) {
      Object.assign(p, point(-sign));
      assert.ok(visible(s, p, point(sign)));
      for (let n = 0; n < 16; n++)
        move(s, p, { x: side ? sign : 0, z: side ? 0 : sign, yaw: 0 }, 0.04);
      assert.ok(
        Math.hypot(p.x - point(sign).x, p.z - point(sign).z) < 0.14,
        JSON.stringify({ x, z, sign }),
      );
      assert.ok(
        blocked(
          s,
          x + (side ? 0 : sign * 1.35),
          z + (side ? sign * 1.35 : 0),
          0,
        ),
      );
    }
  }
});
test("sealed ends stay solid and the north shell has no leaks", () => {
  const s = start([1, 2]),
    p = s.players[1];
  for (const { x, z } of locked) {
    Object.assign(p, {
      x: x - Math.sign(x),
      z,
      yaw: (-Math.sign(x) * Math.PI) / 2,
    });
    assert.ok(!action(s, p));
    for (let i = 0; i < 24; i++)
      move(s, p, { x: 0, z: -1, yaw: p.yaw, run: true }, 0.04);
    assert.ok(Math.abs(p.x) < 13.6);
    assert.ok(!visible(s, p, { x: x + Math.sign(x), z }));
  }
  for (let x = -14; x <= 14; x += 0.1) assert.ok(blocked(s, x, -22, 0));
  for (let z = -22; z <= -10; z += 0.1)
    for (const x of [-14, 16.8]) assert.ok(blocked(s, x, z, 0));
});
test("new practice starts and their floor materials agree with the layout", () => {
  const s = start([0, 1]);
  for (const room of northRooms) {
    const [, x, z] = views.find(([v]) => v === room);
    assert.equal(place({ x, z }), room);
    assert.ok(!blocked(s, x, z));
  }
  assert.equal(floorAt({ x: 10, z: -19 }), "tile");
  assert.equal(floorAt({ x: 3, z: -12 }), "carpet");
  assert.equal(place({ x: -40, z: 0 }), "Basement");
});

import { readFileSync } from "node:fs";
import { resolve } from "../shared/match.js";
import { walls, solid } from "../shared/world.js";
test("the Full scene has 1.4 m of clear width through each opening at player height", () => {
  const inventory = JSON.parse(
    readFileSync("assets/scene-inventory.json", "utf8"),
  );
  assert.deepEqual(inventory.interactionAndCollision.walls, walls);
  assert.deepEqual(inventory.interactionAndCollision.solid, solid);
  for (const g of northGates) {
    const obstructed = inventory.instances.filter(
      ([, , t, x, y, z, w, h, d]) =>
        y - h / 2 < 2.05 &&
        y + h / 2 > 0.06 &&
        Math.abs(x - g.x) < w / 2 + (g.side ? 0.79 : 0.7) &&
        Math.abs(z - g.z) < d / 2 + (g.side ? 0.7 : 0.79),
    );
    assert.deepEqual(obstructed, [], g.north);
  }
});
test("capture and rescue work across each threshold, with the wall beside it blocking both", () => {
  for (const { x, z, side } of northGates) {
    const s = start([1, 2, 3, 4]),
      [h, p, a, b] = s.players;
    const set = (q, d, offset = 0) =>
      Object.assign(q, {
        x: x + (side ? d : offset),
        z: z + (side ? offset : d),
        yaw: side ? Math.PI / 2 : 0,
      });
    set(h, 0.57, 1.5);
    set(p, -0.57, 1.5);
    assert.ok(!visible(s, h, p));
    assert.notEqual(action(s, h)?.[0], "Capture");
    set(h, 0.57);
    set(p, -0.57);
    assert.equal(action(s, h)[0], "Capture");
    action(s, h)[1]();
    resolve(s, 0.34);
    assert.ok(p.caught);
    set(h, 1.37);
    set(a, 0.57, 1.5);
    set(p, -0.57, 1.5);
    assert.notEqual(action(s, a)?.[0], "Rescue");
    set(a, 0.57);
    set(p, -0.57);
    assert.equal(action(s, a)[0], "Rescue");
    action(s, a)[1]();
    resolve(s, 0.43);
    assert.ok(!p.caught && p.injured > 0);
  }
});
test("arcade columns occlude a pursuer and both running lanes clear the bases", () => {
  for (const x of [-5.7, 4.9]) {
    const s = start([1, 2]),
      [h, p] = s.players;
    Object.assign(h, { x: x - 1.1, z: -12 });
    Object.assign(p, { x: x + 1.1, z: -12 });
    assert.ok(!visible(s, h, p));
    for (const z of [-11.06, -12.94]) {
      Object.assign(p, { x: x - 2, z });
      for (let i = 0; i < 23; i++)
        move(s, p, { x: 1, z: 0, yaw: 0, run: true }, 0.04);
      assert.ok(p.x > x + 2);
    }
  }
});
