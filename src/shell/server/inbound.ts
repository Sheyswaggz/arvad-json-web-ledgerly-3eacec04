import { eq } from "drizzle-orm";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { hooks as operatorHooks } from "../../custom/hooks";
import * as schema from "../../server/db/schema";
import { PAYMENT_HOOKS } from "../facets/billing/server/provider-events";
import { CLIENT_IP_HEADER } from "./cookies";
import type { ServerEnv } from "./env";
import { withClientIp } from "./guard";
import { healthRoutes, type ReadinessCheck } from "./health";
import {
  acceptOrNull,
  hookProblems,
  secretProblems,
  verifySignature,
  webhookAccess,
  type AfterCommit,
  type Webhook,
} from "./hooks";
import { createRuntimeContext, type ModeServices } from "./runtime";

/** The path every inbound webhook is served under: POST /inbound/<id>. */
export const INBOUND_PREFIX = "/inbound";

/** The webhooks the inbound app serves: the shell's own (payments, with billing on), then src/custom/hooks.ts's. */
export const INBOUND_HOOKS: readonly Webhook[] = [...PAYMENT_HOOKS, ...operatorHooks];

/** Requests per minute one address may send one webhook; senders deliver in bursts from a few addresses. */
export const INBOUND_RATE = { max: 600, windowMs: 60_000 } as const;
/** Failed signature checks per minute from one address before it is refused outright, across every webhook. */
export const FAILED_SIGNATURE_RATE = { max: 20, windowMs: 60_000 } as const;

export interface InboundOptions {
  /** The client address, rate multiplier and inbound origin are read from it. */
  env: ServerEnv;
  /** By secret variable name, the secrets each holds. */
  secrets: Readonly<Record<string, readonly string[]>>;
  /** What the inbound listener's readiness checks, as the main listener's does. */
  checks: Readonly<Record<string, ReadinessCheck>>;
  /** True once the process is stopping. */
  draining: () => boolean;
}

/** A fixed window per key, in process memory (one instance; see the README for several). */
function windowCounter({ max, windowMs }: { max: number; windowMs: number }) {
  const hits = new Map<string, { start: number; count: number }>();
  const entry = (key: string, now: number) => {
    const e = hits.get(key);
    if (e && now - e.start < windowMs) return e;
    if (hits.size > 10_000)
      for (const [k, v] of hits) if (now - v.start >= windowMs) hits.delete(k);
    const fresh = { start: now, count: 0 };
    hits.set(key, fresh);
    return fresh;
  };
  return {
    /** Counts one hit; the seconds until the window ends when the key is past its limit, else null. */
    hit(key: string): number | null {
      const now = Date.now();
      const e = entry(key, now);
      return ++e.count > max ? Math.ceil((e.start + windowMs - now) / 1000) : null;
    },
    /** The seconds until the window ends when the key is past its limit, else null; counts nothing. */
    over(key: string): number | null {
      const now = Date.now();
      const e = hits.get(key);
      return e && now - e.start < windowMs && e.count >= max
        ? Math.ceil((e.start + windowMs - now) / 1000)
        : null;
    },
  };
}

const NO_STORE = { "cache-control": "no-store" } as const;
// The rest of a refused body is never read, so the connection cannot carry another request.
const UNREAD_BODY = { connection: "close" } as const;

const refuse = (
  c: Context,
  status: 400 | 401 | 404 | 405 | 413 | 415 | 422 | 429 | 500 | 503,
  error: string,
  headers: Record<string, string> = {},
) => c.json({ error }, status, { ...NO_STORE, ...headers });

/** How much of a body past its cap is read and dropped, so a sender still mid-upload reads the 413 rather than a reset. */
const DISCARD_BYTES = 1024 * 1024;

/**
 * The body, or null once it passes `max` bytes. Nothing past `max` is kept: up to DISCARD_BYTES more are read and
 * dropped so the refusal reaches the sender, then the stream is cancelled, so a large body is never held.
 */
export async function readCapped(req: Request, max: number): Promise<Uint8Array | null> {
  if (!req.body) return new Uint8Array();
  const reader = req.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max + DISCARD_BYTES) {
      await reader.cancel();
      return null;
    }
    if (size <= max) parts.push(value);
  }
  if (size > max) return null;
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return out;
}

/** The header set of an app that serves no page: nothing sniffed, framed, cached or sent on as a referrer. */
function inboundHeaders(https: boolean): MiddlewareHandler {
  return async (c, next) => {
    await next();
    c.header("x-content-type-options", "nosniff");
    c.header("x-frame-options", "DENY");
    c.header("referrer-policy", "no-referrer");
    c.header("cache-control", "no-store");
    if (https) c.header("strict-transport-security", "max-age=31536000");
  };
}

/** Stops the start on a webhook or a configured secret that breaks the contract, listener or not. */
export function assertInboundContract(
  hooks: readonly Webhook[],
  secrets: Readonly<Record<string, readonly string[]>>,
): void {
  const problems = [...hookProblems(hooks), ...secretProblems(hooks, secrets)];
  if (problems.length) throw new Error(`inbound webhooks:\n${problems.join("\n")}`);
}

/**
 * The inbound app: what the inbound listener serves, built from production's services only. It holds no auth,
 * no session lookup and no cookie parsing, and refuses any request that carries a cookie, so no browser credential
 * reaches a handler. For each webhook, POST /inbound/<id> runs its checks in the order of their cost: the rate
 * class, the address's failed signatures, the secret, the content type, the declared and streamed size, the
 * signature and its timestamp, the JSON, the schema and event id, the workspace; only a request past all of them
 * runs the handler, as the system, inside one transaction with the event's record, so a failed handler leaves the
 * event to the sender's retry and a repeat is acknowledged unrun.
 */
export function createInboundApp(
  services: ModeServices,
  hooks: readonly Webhook[],
  options: InboundOptions,
): Hono {
  if (services.mode !== "production")
    throw new Error("inbound webhooks are served in production only");
  assertInboundContract(hooks, options.secrets);
  const scale = options.env.rateLimitMultiplier;
  const failures = windowCounter({
    max: FAILED_SIGNATURE_RATE.max * scale,
    windowMs: FAILED_SIGNATURE_RATE.windowMs,
  });

  const app = new Hono();
  app.use(
    "*",
    withClientIp(options.env),
    inboundHeaders(options.env.inbound?.origin.startsWith("https://") ?? false),
  );
  app.use("*", async (c, next) => {
    if (c.req.header("cookie") !== undefined) return refuse(c, 400, "cookie-refused");
    await next();
  });
  app.route(
    "/",
    healthRoutes({
      checks: options.checks,
      draining: options.draining,
      rateLimitMultiplier: scale,
    }),
  );
  for (const hook of hooks) {
    const path = `${INBOUND_PREFIX}/${hook.id}`;
    const rate = windowCounter({
      max: INBOUND_RATE.max * scale,
      windowMs: INBOUND_RATE.windowMs,
    });
    app.post(path, async (c) => {
      const ip = c.req.header(CLIENT_IP_HEADER) ?? "unknown";
      const wait = rate.hit(ip) ?? failures.over(ip);
      if (wait !== null) return refuse(c, 429, "rate-limited", { "retry-after": String(wait) });
      const secrets = options.secrets[hook.signature.secretEnv];
      if (!secrets?.length) return refuse(c, 503, "hook-not-configured");
      if (!/^application\/json(;|$)/i.test(c.req.header("content-type") ?? ""))
        return refuse(c, 415, "json-only");
      // A body declared past what readCapped would read is refused unread; a smaller one is read and dropped.
      if (Number(c.req.header("content-length") ?? 0) > hook.maxBytes + DISCARD_BYTES)
        return refuse(c, 413, "too-large", UNREAD_BODY);
      const bytes = await readCapped(c.req.raw, hook.maxBytes);
      if (!bytes) return refuse(c, 413, "too-large", UNREAD_BODY);
      const verdict = verifySignature(
        hook.signature,
        secrets,
        bytes,
        c.req.raw.headers,
        services.now(),
      );
      if (verdict !== "ok") {
        failures.hit(ip);
        return refuse(c, 401, verdict === "stale" ? "stale-timestamp" : "bad-signature");
      }
      let json: unknown;
      try {
        json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      } catch {
        return refuse(c, 400, "bad-json");
      }
      const event = acceptOrNull(hook, json, c.req.raw.headers);
      if (!event) return refuse(c, 400, "bad-body");
      try {
        const named = await event.workspace(services.db);
        const [workspace] = named
          ? await services.db
              .select({ id: schema.shellWorkspace.id })
              .from(schema.shellWorkspace)
              .where(eq(schema.shellWorkspace.id, named))
              .limit(1)
          : [];
        if (!workspace)
          return hook.noWorkspace === "acknowledge"
            ? c.json({ ok: true, ignored: true }, 200, NO_STORE)
            : refuse(c, 422, "no-workspace");
        const rt = createRuntimeContext(
          services,
          { workspaceId: workspace.id, demoSessionId: null },
          null,
          webhookAccess(workspace.id),
          ip,
        );
        const ran = await rt.write(async (tx): Promise<{ after: AfterCommit | null } | null> => {
          const recorded = await tx
            .insert(schema.shellHookEvent)
            .values({
              hookId: hook.id,
              eventId: event.eventId,
              workspaceId: workspace.id,
              receivedAt: rt.now(),
            })
            .onConflictDoNothing()
            .returning({ eventId: schema.shellHookEvent.eventId });
          if (!recorded.length) return null;
          return { after: (await event.run(rt, tx)) ?? null };
        });
        if (ran?.after)
          await ran
            .after()
            .catch((e: unknown) => console.error(`webhook ${hook.id}: after commit:`, e));
        return c.json(ran ? { ok: true } : { ok: true, duplicate: true }, 200, NO_STORE);
      } catch (e) {
        console.error(`webhook ${hook.id}:`, e);
        return refuse(c, 500, "handler-failed");
      }
    });
    app.all(path, (c) => refuse(c, 405, "post-only", { allow: "POST" }));
  }
  app.notFound((c) => refuse(c, 404, "not-found"));
  return app;
}
