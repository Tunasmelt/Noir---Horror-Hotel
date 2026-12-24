import test from "node:test";
import assert from "node:assert/strict";
import { frameBudget } from "../src/engine/quality.js";
const feed = (budget, ms, seconds) => {
  for (let i = 0; i < Math.ceil((seconds * 1000) / ms); i++) budget.sample(ms);
};
test("Lite reduces only for sustained slow frames and restores gradually", () => {
  const b = frameBudget(true);
  feed(b, 20, 2);
  b.sample(180);
  feed(b, 20, 2);
  assert.equal(b.scale, 1);
  feed(b, 52, 6);
  assert.ok(b.scale < 1);
  feed(b, 55, 15);
  assert.equal(b.scale, 0.72);
  feed(b, 30, 10);
  assert.equal(b.scale, 0.72);
  feed(b, 16, 2);
  assert.equal(b.scale, 0.72);
  feed(b, 16, 30);
  assert.equal(b.scale, 1);
});
test("suspension clears timing windows and fixed resolution remains fixed", () => {
  for (const lite of [true, false]) {
    const b = frameBudget(lite);
    for (let i = 0; i < 6; i++) {
      feed(b, 50, 1);
      b.sample(4000);
    }
    assert.equal(b.scale, 1);
    feed(b, 25, 3);
    assert.equal(b.stats.fps, 40);
    assert.equal(b.stats.p90, 25);
    if (!lite) {
      feed(b, 60, 30);
      assert.equal(b.scale, 1);
    }
  }
});
test("Lite emergency resolution requires persistent severe stalls and recovers gradually", () => {
  const b = frameBudget(true);
  feed(b, 55, 15);
  assert.equal(b.scale, 0.72);
  feed(b, 110, 2);
  assert.equal(b.scale, 0.72);
  feed(b, 110, 12);
  assert.equal(b.scale, 0.6);
  feed(b, 29, 8);
  assert.equal(b.scale, 0.72);
  feed(b, 16, 30);
  assert.equal(b.scale, 1);
});
test("two windows of sustained severe load reach the minimum before a third window",()=>{
  const b=frameBudget(true);
  feed(b,200,1.6);
  assert.equal(b.scale,1);
  feed(b,200,1.6);
  assert.equal(b.scale,.6);
  feed(b,16,7);
  assert.equal(b.scale,.72);
});
test("emergency scale requires sustained overload at the normal minimum", () => {
  const b = frameBudget(true);
  feed(b, 150, 3);
  assert.equal(b.scale, .6);
  feed(b, 150, 3);
  assert.equal(b.scale, .45);
  feed(b, 20, 6);
  assert.equal(b.scale, .6);
  b.sample(2000);
  b.sample(2000);
  b.reset();
  b.sample(2000);
  assert.equal(b.scale, .6);
  b.sample(2000);
  b.sample(2000);
  assert.equal(b.scale, .45);
});
