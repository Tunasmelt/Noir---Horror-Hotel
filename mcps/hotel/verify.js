import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const c = new Client({ name: "noir-review", version: "0.9.0" });
await c.connect(
  new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("./index.js", import.meta.url))],
  }),
);
try {
  const query = async (name, args = {}) =>
    JSON.parse((await c.callTool({ name, arguments: args })).content[0].text);
  assert.equal((await c.listTools()).tools.length, 4);
  const counts = await query("room_meshes");
  const room = await query("room_meshes", { room: "Kitchen", offset: 3 });
  assert.equal(room.total, counts.Kitchen);
  assert.equal(room.rows.length, 30);
  console.log(
    "Scene inventory",
    Object.values(counts).reduce((a, b) => a + b, 0),
    "meshes",
  );
  const props = await query("find_props"),
    models = await query("mesh_budget");
  assert.ok(props.every((p) => models.some((m) => m.name === p.model)));
  assert.ok(
    (await query("find_props", { room: "Reception" })).some(
      (p) => p.model === "bell",
    ),
  );
  assert.equal(
    (await query("check_position", { x: 0, z: -6.5 })).blocked,
    true,
  );
  assert.equal(
    (await query("check_position", { x: 0, z: -5.4 })).blocked,
    false,
  );
  console.log(
    "MCP stdio verified",
    props.length,
    "placements,",
    models.length,
    "props, clear approach and solid desk",
  );
} finally {
  await c.close();
}
