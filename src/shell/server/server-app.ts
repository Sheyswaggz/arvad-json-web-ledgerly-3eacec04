import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { cookieOptions, MODE_COOKIE } from "./cookies";
import type { AppMode, ServerEnv } from "./env";
import { rateClass, sameOrigin, securityHeaders, withClientIp } from "./guard";
import { documentFor, robotsTxt, sitemapXml } from "./heads";
import { healthRoutes, type ReadinessCheck } from "./health";
import { landingFor, MODE_SWITCH_PATH, modeSwitchTarget } from "./mode-switch";
import type { Db } from "./runtime";
import type { StreamTracker } from "./shutdown";
import { loadClientFiles, staticFiles } from "./static";

/** What the server app serves from: each enabled mode's handler, the SPA document, and the drain state. */
export interface ServerAppDeps {
  env: ServerEnv;
  production: {
    app: { fetch: (req: Request) => Response | Promise<Response> };
    db: Db;
    checks: Readonly<Record<string, ReadinessCheck>>;
  } | null;
  demo: {
    fetch: (req: Request) => Promise<Response>;
    now: (req?: Request) => Promise<Date>;
    /** The worker's memory against DEMO_MAX_RSS_MB; readiness reports it. */
    pressure?: () => Promise<{ over: boolean }>;
  } | null;
  /** The SPA document, with `__CSP_NONCE__` where each response's nonce goes. */
  indexHtml: string;
  /** The built client's folder, whose files are served at their paths; null serves none. */
  clientDir: string | null;
  streams: StreamTracker;
  draining: () => boolean;
}

/**
 * Better Auth's session cookie in each mode, as auth.ts names it; under HTTPS it carries the `__Secure-` prefix.
 * Its presence says only that the visitor may be signed in: the document's frame follows it, never access.
 */
export const SESSION_COOKIE: Readonly<Record<AppMode, string>> = {
  production: "app_session",
  demo: "app_demo_session",
};

/** How long one readiness check (a database query, the demo worker's answer) may take. */
const CHECK_TIMEOUT_MS = 2_000;

/** The one HTTP app: health, the mode switch, both modes' APIs, robots, the sitemap, the client's files and the SPA. */
export function createServerApp(deps: ServerAppDeps): Hono {
  const { env, production, demo, streams } = deps;
  const modeOf = (cookie: string | undefined): AppMode =>
    env.modes.length === 1 ? env.modes[0]! : cookie === "demo" ? "demo" : "production";
  const dispatch = async (req: Request, cookie: string | undefined): Promise<Response> =>
    streams.track(
      await (modeOf(cookie) === "demo" ? demo!.fetch(req) : production!.app.fetch(req)),
    );

  const app = new Hono();
  app.use("*", withClientIp(env), securityHeaders(env));
  app.use("*", async (c, next) => {
    await next();
    if (modeOf(getCookie(c, MODE_COOKIE)) === "demo") c.header("x-robots-tag", "noindex");
  });
  app.route(
    "/",
    healthRoutes({
      checks: {
        ...production?.checks,
        // The demo is ready when its worker answers: its database lives inside it.
        ...(demo ? { demo: async () => void (await demo.now()) } : {}),
      },
      // Reported, never a failed check: with production on, a full demo must not take production out of rotation.
      ...(demo?.pressure
        ? {
            reports: {
              "demo-memory": async () => ((await demo.pressure!()).over ? "pressure" : "ok"),
            },
          }
        : {}),
      draining: deps.draining,
      timeoutMs: CHECK_TIMEOUT_MS,
      rateLimitMultiplier: env.rateLimitMultiplier,
    }),
  );
  app.use("/api/*", sameOrigin(env), rateClass("default", env.rateLimitMultiplier));
  app.use("/rpc/*", sameOrigin(env), rateClass("default", env.rateLimitMultiplier));
  app.get("/api/runtime", async (c) => {
    const mode = modeOf(getCookie(c, MODE_COOKIE));
    const now = mode === "demo" ? await demo!.now(c.req.raw) : new Date();
    return c.json({ mode, modes: env.modes, now: now.toISOString() });
  });
  // Sets the mode cookie and answers where to go next: the page asked for when it is safe, else the mode's home.
  app.post("/api/shell/mode", async (c) => {
    const body = await c.req.json<unknown>().catch(() => null);
    const { mode, next } = (typeof body === "object" && body !== null ? body : {}) as {
      mode?: unknown;
      next?: unknown;
    };
    if (!env.modes.includes(mode as AppMode)) return c.json({ error: "mode-not-enabled" }, 400);
    setCookie(c, MODE_COOKIE, mode as AppMode, cookieOptions(env.origin));
    c.header("cache-control", "no-store");
    return c.json({ mode, landing: landingFor(next) });
  });
  app.all("/api/*", (c) => dispatch(c.req.raw, getCookie(c, MODE_COOKIE)));
  app.all("/rpc/*", (c) => dispatch(c.req.raw, getCookie(c, MODE_COOKIE)));
  app.get("/robots.txt", (c) => c.text(robotsTxt(env.origin, modeOf(getCookie(c, MODE_COOKIE)))));
  app.get("/sitemap.xml", async (c) => {
    if (modeOf(getCookie(c, MODE_COOKIE)) === "demo" || !production) return c.notFound();
    c.header("content-type", "application/xml; charset=utf-8");
    return c.body(await sitemapXml(env.origin, production.db));
  });
  if (deps.clientDir) app.use("*", staticFiles(loadClientFiles(deps.clientDir)));
  app.get("/*", async (c) => {
    c.header("cache-control", "no-store");
    const mode = modeOf(getCookie(c, MODE_COOKIE));
    const url = new URL(c.req.url);
    const switchTo = modeSwitchTarget(url, mode, env.modes);
    if (switchTo) return c.redirect(switchTo, 302);
    // The switch page belongs to no mode's content, so no crawler indexes it.
    if (url.pathname === MODE_SWITCH_PATH) c.header("x-robots-tag", "noindex");
    // Demo data lives per visitor, so a demo head names no workspace; production reads the shared database.
    const doc = await documentFor(deps.indexHtml, url.pathname, {
      mode,
      origin: env.origin,
      signedIn:
        getCookie(c, SESSION_COOKIE[mode]) !== undefined ||
        getCookie(c, SESSION_COOKIE[mode], "secure") !== undefined,
      db: mode === "production" ? (production?.db ?? null) : null,
    });
    return c.html(doc.html.replace("__CSP_NONCE__", c.get("secureHeadersNonce") ?? ""), doc.status);
  });
  return app;
}
