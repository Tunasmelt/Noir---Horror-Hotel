import assetCheck from "./plugins/asset-check.js";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react(), assetCheck()],
  optimizeDeps: { include: ["three/addons/libs/meshopt_simplifier.module.js"] },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/meshopt_simplifier.module.js")) return "distance-detail";
          if (id.includes("/node_modules/three/")) return "three";
          if (id.includes("/node_modules/react")) return "react";
        },
      },
    },
  },
});
