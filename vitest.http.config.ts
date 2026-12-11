import { defineConfig } from "vitest/config";

/** HTTP checks against running servers: QA_BASE_URL (demo) and QA_LIMITED_URL (rate limits at their real values). */
export default defineConfig({
  test: { include: ["tests/http/**/*.test.ts"], environment: "node", testTimeout: 60_000 },
});
