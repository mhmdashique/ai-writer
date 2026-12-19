import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3217" },
  webServer: {
    command: "pnpm build && pnpm start -p 3217",
    url: "http://localhost:3217",
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
