import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.e2e.ts",
  use: { baseURL: "http://localhost:3100" },
  webServer: {
    command: "AGENT_MODE=mock PORT=3100 npx tsx src/server.ts",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  reporter: [["list"], ["html", { open: "never" }]],
});
