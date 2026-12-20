import { test } from "node:test";
import assert from "node:assert/strict";
import { inspection } from "../src/engine/inspection.js";
import { action, start, resolve } from "../shared/match.js";
import { gesture } from "../shared/gestures.js";
function prepare(cell = false) {
  const s = start([0, 1]),
    p = s.players[1];
  Object.assign(
    p,
    cell
      ? { x: 2.24, z: -0.04, yaw: -Math.PI / 2, battery: 12 }
      : { x: -11, z: 3.47, yaw: 0 },
  );
  action(s, p)[1]();
  return { s, p };
}
test("holding stretches only the local carry after an award, release stows once", () => {
  for (const cell of [false, true])
    for (const reduced of [false, true]) {
      const { s, p } = prepare(cell),
        ins = inspection();
      assert.equal(ins.step(s, p, true, 0.02), undefined);
      resolve(s, 0.57);
      const before = structuredClone(p.gesture);
      const view = ins.step(s, p, true, 0.05, reduced);
      assert.equal(view.kind, cell ? "battery" : "record");
      assert.deepEqual(p.gesture, before);
      assert.equal(view.mix === 1, reduced);
      for (let i = 0; i < 40; i++) {
        resolve(s, 0.05);
        assert.ok(ins.step(s, p, true, 0.05, reduced).active);
      }
      assert.equal(p.gesture, undefined);
      const closing = ins.step(s, p, false, 0.1);
      assert.ok(!closing.active && gesture(closing).progress > 0.71);
      assert.equal(ins.step(s, p, false, 0.17), undefined);
      assert.equal(cell ? s.taken.length : s.found.length, 1);
      if (cell) assert.equal(p.battery, 72);
    }
});
test("a tap, a cancelled reach or a missing award cannot open an inspection", () => {
  const { s, p } = prepare(),
    ins = inspection();
  p.x = 0;
  resolve(s, 0.57);
  assert.equal(ins.step(s, p, true, 0.05), undefined);
  const valid = prepare();
  resolve(valid.s, 0.57);
  assert.equal(ins.step(valid.s, valid.p, false, 0.05), undefined);
  valid.s.found = [];
  assert.equal(ins.step(valid.s, valid.p, true, 0.05), undefined);
});
test("capture, hiding, CCTV, vaulting, sprinting, end and rollback clear the hand", () => {
  for (const flag of [
    { caught: true },
    { hidden: 0 },
    { camera: true },
    { vault: {} },
    { motion: "Sprint" },
    { out: true },
    { end: true },
    { rollback: true },
  ]) {
    const { s, p } = prepare(),
      ins = inspection();
    resolve(s, 0.57);
    assert.ok(ins.step(s, p, true, 0.05).active);
    if (flag.end) s.end = true;
    else if (flag.rollback) s.found = [];
    else Object.assign(p, flag);
    assert.equal(ins.step(s, p, true, 0.05), undefined);
  }
});
