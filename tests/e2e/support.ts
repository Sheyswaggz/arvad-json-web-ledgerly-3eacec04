import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

/** QA_SIGNIN=email: the production pass, each test signed up as a new owner. */
export const PRODUCTION = process.env.QA_SIGNIN === "email";

/** Each test gets its own demo session (its own schema) signed in as the first demo person; in the production pass, a new owner. */
export const test = base.extend<{ signedIn: Page; problems: string[] }>({
  problems: async ({ page, baseURL }, use) => {
    const problems: string[] = [];
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", (route) => {
      const url = route.request().url();
      if (url.startsWith(origin) || url.startsWith("data:") || url.startsWith("blob:"))
        return route.continue();
      problems.push(`request outside the app's origin: ${url}`);
      return route.abort();
    });
    page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
    page.on("console", (m) => {
      if (
        m.type() === "error" &&
        !/Failed to load resource: the server responded with a status of 5\d\d/.test(m.text())
      )
        problems.push(`console error: ${m.text()}`);
    });
    await use(problems);
  },
  signedIn: async ({ page, baseURL, problems }, use) => {
    const headers = { origin: new URL(baseURL!).origin, "content-type": "application/json" };
    if (PRODUCTION) {
      const email = `owner-${crypto.randomUUID()}@qa.example`;
      const data = { email, password: "qa-password-0001", name: "QA Owner" };
      expect((await page.request.post("/api/auth/sign-up/email", { headers, data })).ok()).toBe(
        true,
      );
    } else {
      expect((await page.request.post("/api/demo/start", { headers })).ok()).toBe(true);
      const data = { personId: "person-0001" };
      expect((await page.request.post("/api/demo/sign-in", { headers, data })).ok()).toBe(true);
    }
    await use(page);
    expect(problems).toEqual([]);
  },
});
export { expect };

/**
 * Loaded, fonts ready and nothing busy. Never "networkidle": the push stream keeps a request open for
 * as long as a signed-in page is.
 */
export async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => !document.querySelector('main [aria-busy="true"]'));
}

/** The heading every screen shows once its data has loaded. */
export async function ready(page: Page) {
  await expect(page.locator("main h1").first()).toBeVisible();
  await settle(page);
}

/**
 * Defects in the design-system package, reported to that engine and excluded by rule and selector only, so
 * any other finding still fails.
 */
const KNOWN_KIT_ISSUES = [
  // The account button shows the initials but is named "Account: <name>" (WCAG 2.5.3, label in name).
  { rule: "label-content-name-mismatch", htmlClass: "ds-site-header-avatar-button" },
];

export async function seriousAxe(page: Page) {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return r.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .flatMap((v) =>
      v.nodes
        .filter(
          (n) =>
            !KNOWN_KIT_ISSUES.some(
              (k) => k.rule === v.id && n.html.includes(`class="${k.htmlClass}"`),
            ),
        )
        .map((n) => `${v.id}: ${n.target.join(" ")}`),
    );
}

export async function horizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

export async function setMode(page: Page, mode: "light" | "dark") {
  await page.addInitScript((m) => localStorage.setItem("ds-appearance", m), mode);
}
