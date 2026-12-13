import "dotenv/config";
import "dotenv/config";
import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { include: ["tests/behavior/**/*.test.ts"], testTimeout: 90_000 },
});
