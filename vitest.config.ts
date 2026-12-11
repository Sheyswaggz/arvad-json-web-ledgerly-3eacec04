import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The design system as vite.config.ts resolves it, so tests import `@app/ds` like the app does.
  resolve: {
    alias: {
      "@app/ds/icons": fileURLToPath(new URL("./packages/ds/src/icons/index.ts", import.meta.url)),
      "@app/ds/social": fileURLToPath(
        new URL("./packages/ds/src/icons/social.ts", import.meta.url),
      ),
      "@app/kit": fileURLToPath(new URL("./src/kit", import.meta.url)),
      "@app/ds": fileURLToPath(new URL("./packages/ds/src/index.ts", import.meta.url)),
    },
  },
  test: {
    include: [
      "tests/api/**/*.test.ts",
      "tests/http/**/*.test.ts",
      "src/kit/**/*.test.ts",
      "src/shell/**/*.test.ts",
      "src/components/**/*.test.ts",
      "src/features/**/*.test.ts",
      "src/domains/**/*.test.ts",
      "src/core-domains/**/*.test.ts",
      "src/integrations/**/*.test.ts",
    ],
    environment: "node",
    pool: "threads",
    hookTimeout: 60_000,
  },
});
