import test from "node:test";
import assert from "node:assert/strict";
import { galleryTest, stages } from "../src/engine/benchmark.js";
test("hidden time and warmup do not count toward three isolated 20 second phases", () => {
  const run = galleryTest();
  let resets = 0;
  const world = {
    width: 640,
    height: 400,
    workload: { calls: 55, triangles: 1200 },
    gpu: { read: () => ({ samples: resets + 1 }) },
    resetGpu() {
      resets++;
    },
    render() {},
  };
  let now = 0;
  for (let i = 0; i < 3; i++) {
    assert.equal(run.stage, stages[i]);
    run.step(now++, world);
    assert.equal(run.state.players.filter((p) => p.light).length, [6, 1, 0][i]);
    run.step(now, world);
    run.step((now += 10000), world);
    assert.equal(run.remaining, 10);
    run.pause();
    run.step((now += 60000), world);
    assert.equal(run.remaining, 10);
    assert.equal(run.step((now += 10000), world), i === 2);
    if (i < 2) assert.equal(run.remaining, 20);
  }
  const r = run.report();
  assert.equal(resets, 2);
  assert.equal(r.frames.seconds, 60);
  assert.deepEqual(Object.keys(r.areas), stages);
  assert.deepEqual(
    Object.values(r.benchmark).map((x) => x.samples),
    [1, 2, 3],
  );
  assert.equal(r.inputAck.samples, 0);
  assert.equal(r.round, undefined);
});
