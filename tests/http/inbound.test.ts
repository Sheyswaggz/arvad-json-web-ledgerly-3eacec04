// The two listeners of a production server with inbound webhooks on: the inbound listener serves only its webhooks
// and its health, refuses any request that carries a cookie and serves no page; the app's listener serves no
// inbound route and keeps the origin check on every /api and /rpc write, the former webhook paths included.
import { createHmac } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { defineWebhook, type Webhook } from "../../src/shell/server/hooks";
import { createInboundApp } from "../../src/shell/server/inbound";
import type { Db } from "../../src/shell/server/runtime";
import { createServerApp } from "../../src/shell/server/server-app";
import { createStreamTracker } from "../../src/shell/server/shutdown";
import { createHarness, person } from "../api/harness";
import { inboundEnv, listen, type Listener } from "./listen";

const SECRET = "inbound-listener-secret-0123456789abcdef";
const HTML = "<!doctype html><html><head><title>App</title></head><body></body></html>";

describe("the inbound listener and the app's listener", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let inbound: Listener;
  let main: Listener;
  let ran = 0;
  let draining = false;
  const hook: Webhook = defineWebhook({
    id: "reports",
    signature: { preset: "stripe", secretEnv: "HOOK_REPORTS_SECRET" },
    maxBytes: 1024,
    body: z.object({ id: z.string(), workspace: z.string() }),
    eventId: (b) => b.id,
    workspace: (b) => b.workspace,
    run: async () => void ran++,
  });
  const signedHeaders = (raw: string) => {
    const t = Math.floor(h.services.now().getTime() / 1000);
    return {
      "content-type": "application/json",
      "stripe-signature": `t=${t},v1=${createHmac("sha256", SECRET).update(`${t}.${raw}`).digest("hex")}`,
    };
  };

  beforeAll(async () => {
    h = await createHarness();
    await h.member(person("u-owner"), "ws-in", "owner");
    const env = inboundEnv();
    inbound = await listen(
      createInboundApp(h.services, [hook], {
        env,
        secrets: { HOOK_REPORTS_SECRET: [SECRET] },
        checks: { database: async () => undefined },
        draining: () => draining,
      }).fetch,
    );
    // The app's listener with a production app that answers every request it is handed, so only the server app's
    // own routing and guards decide what a request gets.
    main = await listen(
      createServerApp({
        env,
        production: {
          app: { fetch: async () => Response.json({ served: "production" }) },
          db: {} as Db,
          checks: {},
        },
        demo: null,
        indexHtml: HTML,
        clientDir: null,
        streams: createStreamTracker(),
        draining: () => false,
      }).fetch,
    );
  });
  afterAll(async () => {
    await inbound.close();
    await main.close();
    await h.close();
  });

  it("takes a signed event without an Origin header, as senders send it", async () => {
    const raw = JSON.stringify({ id: "evt-in-1", workspace: "ws-in" });
    const res = await fetch(`${inbound.url}/inbound/reports`, {
      method: "POST",
      headers: signedHeaders(raw),
      body: raw,
    });
    expect(res.status).toBe(200);
    expect(ran).toBe(1);
  });

  it("refuses any request carrying a cookie, signed or not, before anything else runs", async () => {
    const raw = JSON.stringify({ id: "evt-in-cookie", workspace: "ws-in" });
    for (const cookie of ["app_session=abc", "app_mode=production"]) {
      const res = await fetch(`${inbound.url}/inbound/reports`, {
        method: "POST",
        headers: { ...signedHeaders(raw), cookie },
        body: raw,
      });
      expect(res.status, cookie).toBe(400);
      expect(await res.json()).toEqual({ error: "cookie-refused" });
    }
    const health = await fetch(`${inbound.url}/healthz`, {
      headers: { cookie: "a=b" },
    });
    expect(health.status).toBe(400);
    expect(ran).toBe(1);
  });

  it("serves no page: an unknown path is a 404 and another method on a webhook a 405", async () => {
    for (const path of [
      "/",
      "/dashboard",
      "/inbound/unknown",
      "/api/shell/capabilities",
      "/rpc/shell/me",
    ]) {
      const res = await fetch(`${inbound.url}${path}`);
      expect(res.status, path).toBe(404);
      expect(res.headers.get("content-type")).toMatch(/^application\/json/);
      expect(await res.json()).toEqual({ error: "not-found" });
    }
    const get = await fetch(`${inbound.url}/inbound/reports`);
    expect(get.status).toBe(405);
    expect(get.headers.get("allow")).toBe("POST");
  });

  it("sends the header set of an app with no pages: nothing sniffed, framed or cached, and no page policy", async () => {
    const res = await fetch(`${inbound.url}/inbound/unknown`, {
      method: "POST",
    });
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("content-security-policy")).toBeNull();
  });

  it("answers liveness and readiness on its own, and stops being ready while the process drains", async () => {
    expect(await (await fetch(`${inbound.url}/healthz`)).json()).toEqual({
      status: "live",
    });
    const ready = await fetch(`${inbound.url}/healthz?ready=1`);
    expect(ready.status).toBe(200);
    expect(await ready.json()).toEqual({
      status: "ready",
      checks: { database: "ok" },
    });
    draining = true;
    try {
      expect((await fetch(`${inbound.url}/healthz?ready=1`)).status).toBe(503);
    } finally {
      draining = false;
    }
  });

  it("leaves the app's listener without any inbound route", async () => {
    const raw = JSON.stringify({ id: "evt-in-main", workspace: "ws-in" });
    const res = await fetch(`${main.url}/inbound/reports`, {
      method: "POST",
      headers: signedHeaders(raw),
      body: raw,
    });
    expect(res.status).toBe(404);
    expect(ran).toBe(1);
  });

  it("refuses a write from another origin, or none, on the app's former webhook and payment paths", async () => {
    for (const path of ["/api/shell/payments/events", "/api/hooks/reports"])
      for (const headers of [
        {},
        { origin: "https://evil.example" },
        { origin: "https://hooks.example" },
      ] as Record<string, string>[]) {
        const res = await fetch(`${main.url}${path}`, {
          method: "POST",
          headers: { ...headers, "content-type": "application/json" },
          body: "{}",
        });
        expect(res.status, `${path} ${JSON.stringify(headers)}`).toBe(403);
        expect(await res.json()).toEqual({ error: "bad-origin" });
      }
  });
});
