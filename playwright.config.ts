import path from "node:path";

import { defineConfig } from "@playwright/test";

// The end-to-end tests run their own backend and frontend, on their own ports, with their own
// database file, so they never touch your data or clash with `npm run dev`.
const API_PORT = "8765";
const WEB_PORT = "5199";
export const TEST_DB = path.join(__dirname, "e2e", ".data", "e2e.db");

const env = { ACCOUNTABLE_DB: TEST_DB, ACCOUNTABLE_PORT: API_PORT, ACCOUNTABLE_API_PORT: API_PORT };

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.ts",
  globalSetup: "./e2e/global-setup.ts",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  // The HTML report (playwright-report/) is what CI uploads when a run fails.
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "uv run python -m accountable",
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npm run dev -w frontend -- --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      env,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
