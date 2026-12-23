import { defineConfig } from "@playwright/test";
const port = 3219;
export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.js",
  testIgnore: "hosted.spec.js",
  timeout: 150000,
  expect: { timeout: 45000 },
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:" + port,
    viewport: { width: 640, height: 400 },
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ["--enable-unsafe-swiftshader"],
    },
  },
  webServer: {
    command: "node server/index.js",
    env: { PORT: String(port) },
    url: "http://127.0.0.1:" + port + "/health",
  },
});
