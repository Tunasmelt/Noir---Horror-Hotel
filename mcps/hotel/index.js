import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync } from "node:fs";
import { blocked, place } from "../../shared/world.js";
import { start } from "../../shared/match.js";
const data = JSON.parse(
  readFileSync(new URL("../../assets/catalogue.json", import.meta.url)),
);
const scene = JSON.parse(
  readFileSync(new URL("../../assets/scene-inventory.json", import.meta.url)),
);
const server = new McpServer({ name: "noir-hotel", version: "0.9.0" });
const reply = (value) => ({
  content: [{ type: "text", text: JSON.stringify(value) }],
});
const annotations = { readOnlyHint: true, openWorldHint: false };
server.registerTool(
  "room_meshes",
  {
    description:
      "Return up to 30 full scene mesh instances for one room. Omit room to get counts.",
    inputSchema: {
      room: z.string().max(60).optional(),
      offset: z.number().int().min(0).optional(),
    },
    annotations,
  },
  async ({ room, offset = 0 }) => {
    if (!room) return reply(scene.counts);
    const rows = scene.instances.filter(
      (r) => r[0].toLowerCase() === room.toLowerCase(),
    );
    return reply({
      columns: scene.columns,
      total: rows.length,
      rows: rows.slice(offset, offset + 30),
    });
  },
);
server.registerTool(
  "find_props",
  {
    description:
      "List authored props in a named hotel room. Omit room for all.",
    inputSchema: { room: z.string().max(60).optional() },
    annotations,
  },
  async ({ room }) =>
    reply(
      data.placements.filter(
        (p) => !room || p.room.toLowerCase() === room.toLowerCase(),
      ),
    ),
);
server.registerTool(
  "mesh_budget",
  {
    description:
      "Return local GLB paths, triangle counts and bounding boxes in metres.",
    inputSchema: {},
    annotations,
  },
  async () => reply(data.models),
);
server.registerTool(
  "check_position",
  {
    description:
      "Probe player collision with static furniture and closed doors in a fresh match. Supply a point inside the hotel map.",
    inputSchema: {
      x: z.number().min(-47).max(47),
      z: z.number().min(-10).max(20),
    },
    annotations,
  },
  async (p) =>
    reply({ room: place(p), blocked: blocked(start([1, 2]), p.x, p.z) }),
);
await server.connect(new StdioServerTransport());
