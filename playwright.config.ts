import { defineConfig, devices } from "@playwright/test";

const apiPort = Number(process.env.PLAYWRIGHT_API_PORT ?? 8000);
const frontendPort = Number(process.env.PLAYWRIGHT_FRONTEND_PORT ?? 5173);

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  reporter: process.env.CI ? [["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    channel: "chrome",
    baseURL: `http://127.0.0.1:${frontendPort}`,
  },
  webServer: [
    {
      command: `uv run --no-sync python -m uvicorn backend.app.main:app --port ${apiPort}`,
      port: apiPort,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        ACCOUNTABLE_AUTH_MODE: "test",
        ACCOUNTABLE_TEST_DATABASE: ".accountable-playwright.db",
      },
    },
    {
      command: `npm run dev -w frontend -- --host 127.0.0.1 --port ${frontendPort}`,
      port: frontendPort,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
