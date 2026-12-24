import { defineConfig } from "vitest/config";
import path from "node:path";

/**
 * Integration tests run against a live database (INTEGRATION_DB_URL) and are
 * skipped by default. Run explicitly with:
 *   INTEGRATION_DB_URL=postgresql://... npm run test:integration
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    testTimeout: 30_000,
  },
});
