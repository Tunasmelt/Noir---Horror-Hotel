import {transfers} from "./transfers.js"
import express from "express";
import { createServer } from "node:http";
import { createServer as createSecureServer } from "node:https";
import { attachRooms } from "./rooms.js";
import { serverOptions } from "./config.js";
import { adminOptions, mountAdmin } from "./admin.js";
import { accessOptions, createAccess } from "./access.js";
import { existsSync, readFileSync } from "node:fs";
const app = express();
const dev = process.argv.includes("--dev"), options = serverOptions();
const accessConfig = accessOptions();
const adminConfig = adminOptions(process.env,accessConfig);
const cert = process.env.NOIR_TLS_CERT_FILE, key = process.env.NOIR_TLS_KEY_FILE;
if (Boolean(cert) !== Boolean(key) || (cert && !accessConfig))
  throw Error("Direct TLS requires both certificate and key files and hosted access");
const server = cert ? createSecureServer({cert: readFileSync(cert), key: readFileSync(key), minVersion: "TLSv1.2"}, app) : createServer(app);
server.headersTimeout = 10000;
server.requestTimeout = 30000;
server.keepAliveTimeout = 5000;
server.maxHeadersCount = 64;
if (dev && accessConfig) throw Error("Hosted access requires the production server");
const access = accessConfig && createAccess(accessConfig);
const rooms = attachRooms(server, { ...options, access, allowOtherUpgrades: dev });
app.disable("x-powered-by");
app.get("/health", (_, res) => res.set("Cache-Control", "no-store").json({ ok: true }));
mountAdmin(app,adminConfig,rooms,express.json({limit:"2kb",strict:true}));
if (access) access.mount(app, express.json({limit: "1kb", strict: true}), rooms);
app.get("/access/status", (req,res) => res.set("Cache-Control","no-store").json({ enabled: !!access, guestCode:access?.lookup(req)?.code }));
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
  app.use(transfers("dist", { privateAssets: !!access }));
  app.use(express.static("dist"));
}
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.sendStatus(err.status === 413 ? 413 : err.status === 400 ? 400 : 500);
});
const port = Number(process.env.PORT || 3000);
const bind = process.env.NOIR_BIND_HOST || (access ? "127.0.0.1" : undefined);
server.listen(port, bind, () =>
  console.log("NOIR listening at " + (accessConfig?.origin || "http://localhost:" + port)),
);

if (!dev) {
  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    await rooms.drain();
    server.close(() => process.exit(0));
    server.closeAllConnections();
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}
