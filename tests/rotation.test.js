import test from "node:test";
import assert from "node:assert/strict";
import { assign } from "../server/rotation.js";
for (let count = 2; count <= 6; count++)
  test(count + " seats share each role and spawn once per cycle", () => {
    const ids = Array.from({ length: count }, (_, i) => i + 10);
    const room = {};
    let last;
    for (let cycle = 0; cycle < 5; cycle++) {
      const columns = ids.map(() => new Set());
      for (let i = 0; i < count; i++) {
        const order = assign(room, ids, () => 0.999);
        assert.deepEqual([...order].sort(), ids);
        assert.notEqual(order[0], last);
        last = order[0];
        order.forEach((id, j) => columns[j].add(id));
      }
      assert.ok(columns.every((set) => set.size === count));
    }
  });
test("replacement seats reset the roster and exclude departed players", () => {
  const room = {};
  const first = assign(room, [1, 2, 3, 4], () => 0.999);
  const second = assign(room, [1, 2, 3, 5], () => 0.999);
  assert.notEqual(first[0], second[0]);
  assert.deepEqual([...second].sort(), [1, 2, 3, 5]);
});
