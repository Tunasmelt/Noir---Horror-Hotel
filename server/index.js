import {transfers} from "./transfers.js"
import express from "express";
import { createServer } from "node:http";
import { attachRooms } from "./rooms.js";
import { existsSync } from "node:fs";
const app = express(),
  server = createServer(app);
const dev = process.argv.includes("--dev");
app.disable("x-powered-by");
app.get("/health", (_, res) => res.json({ ok: true }));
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
attachRooms(server);
const port = Number(process.env.PORT || 3000);
server.listen(port, () =>
  console.log("NOIR listening at http://localhost:" + port),
);
