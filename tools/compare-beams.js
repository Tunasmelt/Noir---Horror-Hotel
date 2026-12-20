// Run with the two FRAMES directories produced by tools/beam-review.js.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PNG } from "pngjs";
import assert from "node:assert/strict";
const dirs = process.argv.slice(2);
assert.equal(dirs.length, 2, "Supply baseline and candidate frame directories");
const changes = [];
for (let i = 0; i < 125; i++) {
  const name = String(i).padStart(3, "0") + ".png";
  const [a, b] = await Promise.all(
    dirs.map(async (dir) => {
      const frame = PNG.sync.read(await readFile(join(dir, name)));
      assert.equal(frame.width, 640);
      assert.equal(frame.height, 400);
      return frame.data;
    }),
  );
  let pixels = 0;
  for (let j = 0; j < a.length; j += 4) {
    if (
      a[j] !== b[j] ||
      a[j + 1] !== b[j + 1] ||
      a[j + 2] !== b[j + 2] ||
      a[j + 3] !== b[j + 3]
    )
      pixels++;
  }
  if (pixels) changes.push({ name, pixels });
}
console.log(JSON.stringify({ frames: 125, changes }, null, 2));
assert.equal(changes.length, 0);
