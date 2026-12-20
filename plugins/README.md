# Build plugins

The root Vite configuration loads @vitejs/plugin-react for JSX and Fast Refresh and the local asset-check.js for production builds. The local plugin verifies placement identity, catalogue membership, GLB headers, file lengths and the authored triangle counts. It does not replace a glTF validator or a visual inspection. Run npm run props after geometry or placement edits. npm run build runs the check automatically. Three.js loaders, the Playwright runner and the optional MCP server are separate tools. No hosted editing services or API secrets ship in the client.
