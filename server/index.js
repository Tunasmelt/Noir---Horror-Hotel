import {transfers} from "./transfers.js"
import express from "express";
import { createServer } from "node:http";
import { attachRooms } from "./rooms.js";
import { serverOptions } from "./config.js";
import { existsSync } from "node:fs";
const app = express(),
  server = createServer(app);
const dev = process.argv.includes("--dev"), options = serverOptions();
server.headersTimeout = 10000;
server.requestTimeout = 30000;
server.keepAliveTimeout = 5000;
server.maxHeadersCount = 64;
const rooms = attachRooms(server, { ...options, allowOtherUpgrades: dev });
app.disable("x-powered-by");
app.get("/health", (_, res) => res.set("Cache-Control", "no-store").json({ ok: true }));
if (options.detailedHealth)
  app.get("/health/rooms", (_, res) => res.set("Cache-Control", "no-store").json(rooms.stats()));
if (dev) {
  const { createServer: createVite } = await import("vite");
  const vite = await createVite({
    server: { middlewareMode: true, hmr: { server, path: "/vite-hmr" } },
  });
  app.use(vite.middlewares);
} else {
  if (!existsSync("dist/index.html"))
    throw new Error("Build the client with npm run build before starting.");
  app.use(transfers("dist"));
  app.use(express.static("dist"));
}
const port = Number(process.env.PORT || 3000);
server.listen(port, () =>
  console.log("NOIR listening at http://localhost:" + port),
);
