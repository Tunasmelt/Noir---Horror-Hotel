import { get } from "node:http";
import { readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
const base = process.env.NOIR_URL || "http://localhost:3000/";
function download(path, encoding) {
  return new Promise((resolve, reject) =>
    get(
      new URL(path, base),
      { headers: { "Accept-Encoding": encoding } },
      (res) => {
        const chunks = [];
        res.on("data", (b) => chunks.push(b));
        res.on("error", reject);
        res.on("end", () => {
          if (res.statusCode !== 200)
            return reject(Error("Bad status " + res.statusCode));
          const b = Buffer.concat(chunks);
          resolve({
            size: b.length,
            digest: createHash("sha256")
              .update(
                res.headers["content-encoding"] === "gzip" ? gunzipSync(b) : b,
              )
              .digest("hex"),
          });
        });
      },
    ).on("error", reject),
  );
}
for (const dir of ["assets", "hands", "hands-lite", "models", "lite"]) {
  let identity = 0,
    gzip = 0,
    files = 0;
  for (const file of await readdir("dist/" + dir)) {
    if (!/\.(glb|js|css)$/.test(file)) continue;
    const path = dir + "/" + file;
    const [a, b] = await Promise.all(
      ["identity", "gzip"].map((enc) => download(path, enc)),
    );
    assert.equal(a.digest, b.digest, path);
    identity += a.size;
    gzip += b.size;
    files++;
  }
  console.log(
    JSON.stringify({
      dir,
      files,
      identity,
      gzip,
      savedPercent: +(100 * (1 - gzip / identity)).toFixed(1),
    }),
  );
}
