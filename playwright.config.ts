import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:4179/cs2-life-sim/",
    trace: "on-first-retry"
  },
  webServer: {
    command: "node ./node_modules/vite/bin/vite.js preview --port 4179 --strictPort --host 127.0.0.1",
    url: "http://127.0.0.1:4179/cs2-life-sim/",
    reuseExistingServer: !process.env.CI
  },
  projects: [
    {
      name: "mobile-360",
      use: { ...devices["Pixel 5"], viewport: { width: 360, height: 800 } }
    },
    {
      name: "mobile-390",
      use: { ...devices["Pixel 5"], viewport: { width: 390, height: 844 } }
    },
    {
      name: "mobile-430",
      use: { ...devices["Pixel 5"], viewport: { width: 430, height: 932 } }
    },
    {
      name: "desktop-1280",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } }
    }
  ]
});
