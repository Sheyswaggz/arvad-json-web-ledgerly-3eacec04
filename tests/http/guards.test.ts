// The request guards every app ships: same origin for writes, the RPC CSRF header, signed-out calls refused and
// never cached, security headers, and the rate class.
import { Hono } from "hono";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAuth } from "../../src/shell/server/auth";
import type { ServerEnv } from "../../src/shell/server/env";
import { rateClass, sameOrigin, securityHeaders } from "../../src/shell/server/guard";
import { memoryStore } from "../../src/shell/server/files";
import { createModeApp } from "../../src/shell/server/http";
import { createHarness } from "../api/harness";

const ORIGIN = "https://app.example";
const env = { origin: ORIGIN } as ServerEnv;

describe("request guards", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let app: ReturnType<typeof createModeApp>;
  beforeAll(async () => {
    h = await createHarness();
    const auth = createAuth({
      db: h.db,
      mode: "production",
      secret: "test-secret-0123456789abcdef-0123456789",
      origin: ORIGIN,
      rateLimitMultiplier: 1,
      mayCreateUser: async () => false,
      sendAuthEmail: async () => undefined,
    });
    app = createModeApp(h.services, auth, memoryStore(1024 * 1024));
  });
  afterAll(() => h.close());

  it("refuses a write from another origin and lets the app's own through", async () => {
    const guarded = new Hono().use("*", sameOrigin(env)).all("*", (c) => c.text("ok"));
    expect((await guarded.request("/rpc/x", { method: "POST" })).status).toBe(403);
    expect(
      (
        await guarded.request("/rpc/x", {
          method: "POST",
          headers: { origin: "https://evil.example" },
        })
      ).status,
    ).toBe(403);
    expect(
      (await guarded.request("/rpc/x", { method: "POST", headers: { origin: ORIGIN } })).status,
    ).toBe(200);
    expect((await guarded.request("/rpc/x")).status).toBe(200);
  });

  it("refuses an RPC call without the CSRF header", async () => {
    const res = await app.request("/rpc/shell/me", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"json":{}}',
    });
    // Refused before sign-in is even looked at: 403 for the token, not the 401 a signed-out call gets.
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ json: { code: "CSRF_TOKEN_MISMATCH" } });
  });

  it("refuses a signed-out call and marks the answer uncacheable", async () => {
    const res = await app.request("/rpc/shell/me", {
      method: "POST",
      headers: { "content-type": "application/json", "x-csrf-token": "orpc" },
      body: '{"json":{}}',
    });
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("sends a content security policy that allows only the app's own scripts and no framing", async () => {
    const res = await new Hono()
      .use("*", securityHeaders(env))
      .get("/", (c) => c.text("ok"))
      .request("/");
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("answers 429 past the rate class's limit", async () => {
    const limited = new Hono().use("*", rateClass("public-write")).all("*", (c) => c.text("ok"));
    const codes: number[] = [];
    for (let i = 0; i < 31; i++)
      codes.push((await limited.request("/", { method: "POST" })).status);
    expect(codes.slice(0, 30).every((c) => c === 200)).toBe(true);
    expect(codes[30]).toBe(429);
  });
  it("keeps a response's own CSP", async () => {
    const app = new Hono().use("*", securityHeaders(env));
    app.get("/f", (c) =>
      c.body("x", 200, { "content-security-policy": "default-src 'none'; sandbox" }),
    );
    const res = await app.request("/f");
    expect(res.headers.get("content-security-policy")).toBe("default-src 'none'; sandbox");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
  });
});
