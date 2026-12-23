import { readFile } from "node:fs/promises";
import { readdirSync } from "node:fs";
import { join, extname } from "node:path";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
const compress = promisify(gzip);

// Enumerate only generated client bundles and rigs. Share one compression
// promise between concurrent seats, retaining no more than the built set.
export function transfers(root, { privateAssets = false } = {}) {
  const files = new Map();
  for (const dir of ["hands", "hands-lite", "models", "lite", "assets"]) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      if (
        !entry.isFile() ||
        !(dir === "assets" ? /\.(js|css)$/ : /\.glb$/).test(entry.name)
      )
        continue;
      files.set("/" + dir + "/" + entry.name, {
        path: join(root, dir, entry.name),
      });
    }
  }
  return async (req, res, next) => {
    const file = files.get(req.path);
    if (!file || req.method !== "GET") return next();
    res.vary("Accept-Encoding");
    if (
      req.headers.range ||
      req.acceptsEncodings("gzip", "identity") !== "gzip"
    )
      return next();
    try {
      file.zipped ??= readFile(file.path).then((data) =>
        compress(data, { level: 2 }),
      );
      const body = await file.zipped;
      if (res.destroyed) return;
      res
        .type(extname(file.path))
        .set("Content-Encoding", "gzip")
        .set("Cache-Control", privateAssets ? "private, no-store" : "public, max-age=0, must-revalidate")
        .send(body);
    } catch {
      delete file.zipped;
      next();
    }
  };
}
