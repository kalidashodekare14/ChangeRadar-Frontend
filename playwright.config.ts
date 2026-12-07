import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT || 3100);
const baseURL = process.env.PLAYWRIGHT_BASE_URL || `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      BACKEND_URL: process.env.BACKEND_URL || "https://changeradar-backend.onrender.com",
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_API_MOCKING: "false",
      NEXT_PUBLIC_DEMO_ENABLED: "true",
      NEXT_PUBLIC_GITHUB_URL: "https://github.com/example/changeradar",
      NEXT_PUBLIC_STORAGE_ORIGIN: "https://storage.example.com",
    },
  },
});
