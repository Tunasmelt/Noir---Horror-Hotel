# Optional project MCP

The local hotel server provides four read-only tools over standard input and output. It runs separately from the browser and the multiplayer server. It uses the catalogue on startup. Restart it after exporting new assets. It needs Node and its own lockfile. From the project root run

    npm ci --prefix mcps/hotel
    npm test --prefix mcps/hotel

For an MCP client that supports stdio, set the executable to node and the single argument to the absolute path of mcps/hotel/index.js. See example.json. No API keys or network listener are needed. The smoke test connects a real SDK client.

| Tool | Question |
| --- | --- |
| room_meshes | Which architectural and prop meshes are present? Omit room for counts or supply room and an optional offset for pages of 30. |
| find_props | Which authored props are in Room 102? Supply room as an optional exact name. |
| mesh_budget | What are the model extents and Full and Lite triangle counts? |
| check_position | Would the default player hit a collider at these x and z coordinates? Use only inside mapped areas. The query assumes closed doors and omits temporary vault reservations. |

These tools read project data. They cannot install external plugins, alter files or reach a live room.
