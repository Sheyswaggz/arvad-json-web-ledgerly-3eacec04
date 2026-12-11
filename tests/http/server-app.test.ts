// The server app every build serves: demo responses are never indexed, /healthz answers liveness and readiness,
// POST /api/shell/mode moves a visitor between modes, and a ?mode= link goes through the switch page.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOOT_END, BOOT_START, PAGE_FRAME } from "../../src/generated/boot";
import { createAuth } from "../../src/shell/server/auth";
import type { AppMode, ServerEnv } from "../../src/shell/server/env";
import type { ReadinessCheck } from "../../src/shell/server/health";
import { landingFor, modeSwitchTarget } from "../../src/shell/server/mode-switch";
import type { Db } from "../../src/shell/server/runtime";
import { createServerApp, SESSION_COOKIE } from "../../src/shell/server/server-app";
import { createStreamTracker } from "../../src/shell/server/shutdown";
import { appPath } from "../../src/shell/client/runtime";

const ORIGIN = "https://app.example";
const HTML = "<!doctype html><html><head><title>App</title></head><body></body></html>";

function serverApp(
  modes: AppMode[],
  options: {
    checks?: Record<string, ReadinessCheck>;
    draining?: boolean;
    indexHtml?: string;
    origin?: string;
  } = {},
) {
  const env = {
    modes,
    origin: options.origin ?? ORIGIN,
    trustedProxyHops: 0,
    rateLimitMultiplier: 1,
  } as ServerEnv;
  const answer = (mode: AppMode) => async () =>
    new Response(JSON.stringify({ served: mode }), {
      headers: { "content-type": "application/json" },
    });
  const app = createServerApp({
    env,
    production: modes.includes("production")
      ? {
          app: { fetch: answer("production") },
          db: {} as Db,
          checks: options.checks ?? { database: async () => undefined },
        }
      : null,
    demo: modes.includes("demo") ? { fetch: answer("demo"), now: async () => new Date(0) } : null,
    indexHtml: options.indexHtml ?? HTML,
    clientDir: null,
    streams: createStreamTracker(),
    draining: () => options.draining ?? false,
  });
  // The bindings @hono/node-server gives each request, which the client address middleware reads.
  const bindings = { incoming: { socket: { remoteAddress: "127.0.0.1" } } };
  return { request: (path: string, init?: RequestInit) => app.request(path, init, bindings) };
}

const cookie = (mode: AppMode) => ({ cookie: `app_mode=${mode}` });

describe("X-Robots-Tag", () => {
  it("marks every demo response noindex, and no production one", async () => {
    const demo = serverApp(["demo"]);
    for (const path of ["/", "/dashboard", "/api/runtime", "/robots.txt", "/healthz"])
      expect((await demo.request(path)).headers.get("x-robots-tag"), path).toBe("noindex");
    const both = serverApp(["production", "demo"]);
    expect(
      (await both.request("/dashboard", { headers: cookie("demo") })).headers.get("x-robots-tag"),
    ).toBe("noindex");
    expect(
      (await both.request("/dashboard", { headers: cookie("production") })).headers.get(
        "x-robots-tag",
      ),
    ).toBeNull();
    // A visitor without the cookie is in production.
    expect((await both.request("/dashboard")).headers.get("x-robots-tag")).toBeNull();
    expect(
      (
        await serverApp(["production"]).request("/dashboard", {
          headers: cookie("demo"),
        })
      ).headers.get("x-robots-tag"),
    ).toBeNull();
  });
});

describe("/healthz", () => {
  it("answers liveness without running any check, never cached", async () => {
    let ran = 0;
    const app = serverApp(["production"], {
      checks: { database: async () => void ran++ },
    });
    const res = await app.request("/healthz");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "live" });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(ran).toBe(0);
  });

  it("answers ready only when every check passes", async () => {
    const ok = await serverApp(["production", "demo"]).request("/healthz?ready=1");
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({
      status: "ready",
      checks: { database: "ok", demo: "ok" },
    });
    expect(ok.headers.get("cache-control")).toBe("no-store");
    const failing = serverApp(["production"], {
      checks: {
        database: async () => undefined,
        migrations: async () => Promise.reject(new Error("behind")),
      },
    });
    const res = await failing.request("/healthz?ready=1");
    expect(res.status).toBe(503);
    // The cause stays in the log; the answer names only the check.
    expect(await res.json()).toEqual({
      status: "not-ready",
      checks: { database: "ok", migrations: "failed" },
    });
  });

  it("counts a check that hangs as not ready", async () => {
    const app = serverApp(["production"], {
      checks: { database: () => new Promise<void>(() => undefined) },
    });
    const res = await app.request("/healthz?ready=1");
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      status: "not-ready",
      checks: { database: "timeout" },
    });
  });

  it("stays live but stops being ready while the process drains", async () => {
    const app = serverApp(["demo"], { draining: true });
    expect((await app.request("/healthz")).status).toBe(200);
    const res = await app.request("/healthz?ready=1");
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ status: "draining" });
  });
});

describe("POST /api/shell/mode", () => {
  const post = (app: ReturnType<typeof serverApp>, body: unknown, origin = ORIGIN) =>
    app.request("/api/shell/mode", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  it("sets the mode cookie and answers the landing route", async () => {
    const res = await post(serverApp(["production", "demo"]), {
      mode: "demo",
      next: "/probe?view=board",
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      mode: "demo",
      landing: "/probe?view=board",
    });
    expect(res.headers.get("set-cookie")).toMatch(
      /^app_mode=demo; Path=\/; HttpOnly; Secure; SameSite=Lax/,
    );
  });

  it("lands on the home when the page asked for is not one of this app's", async () => {
    const app = serverApp(["production", "demo"]);
    for (const next of [
      undefined,
      "https://evil.example/",
      "//evil.example",
      "/\\evil.example",
      "/api/auth/sign-out",
      "/switch-mode?to=demo",
    ])
      expect(await (await post(app, { mode: "production", next })).json(), String(next)).toEqual({
        mode: "production",
        landing: "/",
      });
  });

  it("refuses a mode that is not enabled, a body that names none, and another origin", async () => {
    const demoOnly = serverApp(["demo"]);
    expect((await post(demoOnly, { mode: "production" })).status).toBe(400);
    expect((await post(demoOnly, "demo")).status).toBe(400);
    const refused = await post(demoOnly, { mode: "demo" }, "https://evil.example");
    expect(refused.status).toBe(403);
    expect(refused.headers.get("set-cookie")).toBeNull();
  });
});

describe("the origin check on /api and /rpc", () => {
  it("refuses every write without the app's origin, the former webhook and payment paths included", async () => {
    const app = serverApp(["production"]);
    for (const path of [
      "/api/shell/capabilities",
      "/api/shell/payments/events",
      "/api/hooks/reports",
      "/api/anything/else",
      "/rpc/shell/me",
    ])
      for (const origin of [undefined, "https://evil.example", "null"]) {
        const res = await app.request(path, {
          method: "POST",
          body: "{}",
          headers: origin ? { origin } : {},
        });
        expect(res.status, `${path} ${origin}`).toBe(403);
        expect(await res.json()).toEqual({ error: "bad-origin" });
      }
    const same = await app.request("/api/shell/payments/events", {
      method: "POST",
      body: "{}",
      headers: { origin: ORIGIN },
    });
    expect(await same.json()).toEqual({ served: "production" });
  });
});

describe("the boot frame by session", () => {
  const INDEX = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  const frameOf = async (res: Response) => {
    const html = await res.text();
    return html.slice(html.indexOf(BOOT_START) + BOOT_START.length, html.indexOf(BOOT_END));
  };
  const appFrame = INDEX.slice(
    INDEX.indexOf(BOOT_START) + BOOT_START.length,
    INDEX.indexOf(BOOT_END),
  );

  it("draws the signed-in frame only for a visitor with the mode's session cookie", async () => {
    const both = serverApp(["production", "demo"], { indexHtml: INDEX });
    const page = (cookie?: string) =>
      both.request("/dashboard", cookie ? { headers: { cookie } } : undefined);
    expect(await frameOf(await page())).toBe(PAGE_FRAME);
    expect(await frameOf(await page("app_session=t"))).toBe(appFrame);
    expect(await frameOf(await page("__Secure-app_session=t"))).toBe(appFrame);
    expect(await frameOf(await page("app_mode=demo; app_demo_session=t"))).toBe(appFrame);
    // One mode's session says nothing about the other's.
    expect(await frameOf(await page("app_mode=demo; app_session=t"))).toBe(PAGE_FRAME);
    expect(await frameOf(await page("app_demo_session=t"))).toBe(PAGE_FRAME);
    expect(await frameOf(await page("app_session_other=t"))).toBe(PAGE_FRAME);
  });

  it("names the session cookies Better Auth sets in each mode, over HTTP and HTTPS", async () => {
    for (const mode of ["production", "demo"] as const)
      for (const origin of ["http://localhost:3000", ORIGIN]) {
        const auth = createAuth({
          db: {} as Db,
          mode,
          secret: "test-secret-0123456789abcdef-0123456789",
          origin,
          rateLimitMultiplier: 1,
          mayCreateUser: async () => false,
          sendAuthEmail: async () => undefined,
        });
        const name = (await auth.$context).authCookies.sessionToken.name;
        expect(name, `${mode} ${origin}`).toBe(
          `${origin.startsWith("https://") ? "__Secure-" : ""}${SESSION_COOKIE[mode]}`,
        );
      }
  });
});

describe("?mode= links", () => {
  it("send a visitor to the switch page when both modes are on and the link names the other one", async () => {
    const both = serverApp(["production", "demo"]);
    const res = await both.request("/probe/item-1?tab=notes&mode=demo", {
      headers: cookie("production"),
    });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(
      "/switch-mode?to=demo&next=%2Fprobe%2Fitem-1%3Ftab%3Dnotes",
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
    const back = await both.request("/dashboard?mode=production", {
      headers: cookie("demo"),
    });
    expect(back.headers.get("location")).toBe("/switch-mode?to=production&next=%2Fdashboard");
  });

  it("are ignored with one mode on, for the mode the visitor is in, and for a value naming no mode", async () => {
    for (const [modes, path, mode] of [
      [["demo"], "/dashboard?mode=production", "demo"],
      [["production"], "/dashboard?mode=demo", "production"],
      [["production", "demo"], "/dashboard?mode=demo", "demo"],
      [["production", "demo"], "/dashboard?mode=staging", "production"],
    ] as const) {
      const res = await serverApp([...modes]).request(path, {
        headers: cookie(mode),
      });
      expect(res.status, `${modes.join(",")} ${path}`).toBe(200);
      expect(await res.text()).toContain("<title>");
    }
  });

  it("keep the switch page itself out of search indexes", async () => {
    const res = await serverApp(["production", "demo"]).request("/switch-mode?to=demo&next=%2F");
    expect(res.status).toBe(200);
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
  });

  it("build the switch page's target from the link's own path only", () => {
    const url = (s: string) => new URL(s, ORIGIN);
    expect(modeSwitchTarget(url("/a?mode=demo&mode=x"), "production", ["production", "demo"])).toBe(
      "/switch-mode?to=demo&next=%2Fa",
    );
    expect(modeSwitchTarget(url("/a"), "production", ["production", "demo"])).toBeNull();
    expect(
      modeSwitchTarget(url("/switch-mode?mode=demo"), "production", ["production", "demo"]),
    ).toBe("/switch-mode?to=demo&next=%2F");
  });
});

describe("the landing path, on the server and in the client", () => {
  const cases: [unknown, string][] = [
    ["/dashboard", "/dashboard"],
    ["/probe?view=board#top", "/probe?view=board#top"],
    ["/a/../b", "/b"],
    [null, "/"],
    [42, "/"],
    ["", "/"],
    ["dashboard", "/"],
    ["//evil.example/x", "/"],
    ["/\\evil.example", "/"],
    ["/\tevil", "/"],
    ["https://evil.example", "/"],
    ["/api/runtime", "/"],
    ["/rpc/shell/me", "/"],
    ["/switch-mode?to=demo", "/"],
    [`/${"a".repeat(3000)}`, "/"],
  ];
  it("is a page of this app or the home, whatever the parameter holds", () => {
    for (const [next, landing] of cases) {
      expect(landingFor(next), JSON.stringify(next)).toBe(landing);
      expect(appPath(next), JSON.stringify(next)).toBe(landing);
    }
  });
});
