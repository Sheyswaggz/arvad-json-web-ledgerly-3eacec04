import { defineConfig } from "@playwright/test";

/** QA tiers (PLAN §8) against a running app at QA_BASE_URL; the demo runs on a frozen clock. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: Number(process.env.QA_WORKERS ?? 4),
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: process.env.QA_REPORT ?? "test-results/report.json" }],
  ],
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.001, animations: "disabled", caret: "hide" } },
  use: {
    baseURL: process.env.QA_BASE_URL ?? "http://localhost:3000",
    trace: "off",
    screenshot: "off",
  },
  projects: [
    { name: "fast", testMatch: /fast\.spec\.ts/ },
    { name: "builder", testMatch: /builder\.spec\.ts/ },
    { name: "full", testMatch: /full\.spec\.ts/ },
  ],
});
