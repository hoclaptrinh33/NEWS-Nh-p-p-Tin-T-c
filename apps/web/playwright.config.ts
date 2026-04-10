import { defineConfig, devices } from "@playwright/test";

const E2E_WEB_PORT = Number(process.env.E2E_WEB_PORT ?? "3110");
const E2E_BASE_URL = `http://127.0.0.1:${E2E_WEB_PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: "list",
  expect: {
    timeout: 15000,
  },
  use: {
    baseURL: E2E_BASE_URL,
    trace: "on-first-retry",
    headless: true,
  },
  webServer: {
    command:
      `node -e "try { require('fs').rmSync('.next', { recursive: true, force: true }); } catch (_) {}" && npm run dev -- --hostname 127.0.0.1 --port ${E2E_WEB_PORT}`,
    port: E2E_WEB_PORT,
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      ...process.env,
      NEXT_PUBLIC_API_BASE_URL: "http://127.0.0.1:59999/v1",
      API_BASE_URL: "http://127.0.0.1:59999/v1",
    },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
