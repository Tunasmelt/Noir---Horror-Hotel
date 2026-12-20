import test from "node:test";
import assert from "node:assert/strict";
import { gpuTimer } from "../src/engine/gpuTimer.js";

function device() {
  let index = 0,
    active;
  return {
    QUERY_RESULT_AVAILABLE: 1,
    QUERY_RESULT: 2,
    free: [],
    ready: false,
    disjoint: false,
    reads: 0,
    getExtension: () => ({ TIME_ELAPSED_EXT: 3, GPU_DISJOINT_EXT: 4 }),
    createQuery: () => ({ id: ++index }),
    getQuery: () => active,
    isContextLost: () => false,
    getParameter() {
      return this.disjoint;
    },
    getQueryParameter(q, k) {
      if (k === 1) return this.ready;
      assert.ok(this.ready);
      this.reads++;
      return q.id === 1 ? 14500000 : 1250000;
    },
    beginQuery(_, q) {
      assert.ok(!active);
      active = q;
    },
    endQuery() {
      assert.ok(active);
      active = null;
    },
    deleteQuery(q) {
      this.free.push(q.id);
    },
  };
}
function submit(timer) {
  assert.ok(timer.begin());
  timer.endWorld();
  timer.beginHands();
  timer.endHands();
}
test("GPU timings are optional and absent values do not appear as zeros", () => {
  const t = gpuTimer({ getExtension: () => null });
  assert.deepEqual(t.read(), { status: "unavailable", samples: 0 });
});
test("GPU timings use a single reusable pair without blocking the next frame", () => {
  const gl = device(),
    t = gpuTimer(gl);
  submit(t);
  for (let i = 0; i < 20; i++) assert.equal(t.begin(), false);
  assert.equal(gl.reads, 0);
  gl.ready = true;
  assert.deepEqual(t.read(), {
    status: "sampled",
    samples: 1,
    discarded: 0,
    worldMs: 14.5,
    handsMs: 1.25,
  });
  for (let i = 1; i < 15; i++) assert.equal(t.begin(), false);
  submit(t);
  assert.equal(t.read().samples, 2);
  t.dispose();
  assert.deepEqual(gl.free, [1, 2]);
});
test("a clock discontinuity before completion invalidates both measurements", () => {
  const gl = device(),
    t = gpuTimer(gl);
  submit(t);
  gl.disjoint = true;
  assert.equal(t.read().samples, 0);
  gl.disjoint = false;
  gl.ready = true;
  assert.deepEqual(t.read(), {
    status: "no valid samples",
    samples: 0,
    discarded: 1,
  });
  t.dispose();
});
