import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { gunzipSync } from "node:zlib";
import { readFile, readdir } from "node:fs/promises";
import { get } from "node:http";
import express from "express";
import { transfers } from "../server/transfers.js";
test("compressed production rigs match source bytes and preserve ranges and validation", async (t) => {
  const app = express();
  app.use(transfers("dist"));
  app.use(express.static("dist"));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const request = (path, headers = {}) =>
    new Promise((resolve, reject) =>
      get(
        "http://127.0.0.1:" + server.address().port + path,
        { headers: { "accept-encoding": "gzip", ...headers } },
        async (res) => {
          const chunks = [];
          for await (const c of res) chunks.push(c);
          resolve({
            body: Buffer.concat(chunks),
            headers: res.headers,
            status: res.statusCode,
          });
        },
      ).on("error", reject),
    );
  for (const name of await readdir("dist/assets")) {
    if (!/\.(js|css)$/.test(name)) continue;
    const response = await request("/assets/" + name);
    assert.match(
      response.headers["content-type"],
      name.endsWith(".js") ? /javascript/ : /text\/css/,
    );
  }
  for (const dir of ["hands", "hands-lite", "models", "lite"]) {
    const path = "/" + dir + "/Detective.glb",
      raw = await readFile("dist" + path);
    const [a, b] = await Promise.all([request(path), request(path)]);
    assert.equal(a.headers["content-encoding"], "gzip");
    assert.match(a.headers.vary, /Accept-Encoding/i);
    assert.ok(a.body.length < raw.length);
    assert.deepEqual(a.body, b.body);
    assert.deepEqual(gunzipSync(a.body), raw);
    assert.equal(
      (await request(path, { "if-none-match": a.headers.etag })).status,
      304,
    );
    assert.deepEqual(
      (await request(path, { "accept-encoding": "identity" })).body,
      raw,
    );
    const slice = await request(path, { range: "bytes=0-9" });
    assert.equal(slice.status, 206);
    assert.deepEqual(slice.body, raw.subarray(0, 10));
  }
});
