import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context, MiddlewareHandler } from "hono";
import { NONCE, secureHeaders } from "hono/secure-headers";
import { CLIENT_IP_HEADER } from "./cookies";
import type { ServerEnv } from "./env";

/** The client address the shell trusts: the socket's, or the given hop from the right of X-Forwarded-For. */
function clientIp(c: Context, trustedProxyHops: number): string {
  const socket = getConnInfo(c).remote.address ?? "unknown";
  if (trustedProxyHops === 0) return socket;
  const hops = (c.req.header("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return hops[hops.length - trustedProxyHops] ?? socket;
}

/** Replaces any client-sent copy of the trusted IP header, so Better Auth and the rate classes read one address. */
export function withClientIp(env: ServerEnv): MiddlewareHandler {
  return async (c, next) => {
    const headers = new Headers(c.req.raw.headers);
    headers.set(CLIENT_IP_HEADER, clientIp(c, env.trustedProxyHops));
    c.req.raw = new Request(c.req.raw, { headers });
    await next();
  };
}

/** CSRF for the shell's own routes: a non-GET request must come from the app's origin. */
export function sameOrigin(env: ServerEnv): MiddlewareHandler {
  return async (c, next) => {
    if (c.req.method === "GET" || c.req.method === "HEAD") return next();
    if (c.req.header("origin") !== env.origin) return c.json({ error: "bad-origin" }, 403);
    await next();
  };
}

export type RateClass = "default" | "public-write";
const LIMITS: Record<RateClass, { max: number; windowMs: number }> = {
  default: { max: 600, windowMs: 60_000 },
  "public-write": { max: 30, windowMs: 60_000 },
};

/** A fixed window per client address and class, in process memory (one instance; see the README for several). */
export function rateClass(name: RateClass, multiplier = 1): MiddlewareHandler {
  const { windowMs } = LIMITS[name];
  const max = LIMITS[name].max * multiplier;
  const hits = new Map<string, { start: number; count: number }>();
  return async (c, next) => {
    const ip = c.req.header(CLIENT_IP_HEADER) ?? "unknown";
    const now = Date.now();
    const entry = hits.get(ip);
    if (!entry || now - entry.start >= windowMs) hits.set(ip, { start: now, count: 1 });
    else if (++entry.count > max) {
      c.header("retry-after", String(Math.ceil((entry.start + windowMs - now) / 1000)));
      return c.json({ error: "rate-limited" }, 429);
    }
    if (hits.size > 10_000)
      for (const [k, v] of hits) if (now - v.start >= windowMs) hits.delete(k);
    await next();
  };
}

/** The page CSP and the shared header set; a response that sets its own header (an upload, an SVG) keeps it. */
export function securityHeaders(env: ServerEnv): MiddlewareHandler {
  return secureHeaders({
    // Off, the per-response policies (an upload's sandbox, an SVG's default-src 'none') would give way to the page's.
    overwrite: false,
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", NONCE],
      styleSrcAttr: ["'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      fontSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'none'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
    strictTransportSecurity: env.origin.startsWith("https://")
      ? "max-age=31536000; includeSubDomains"
      : false,
    xContentTypeOptions: "nosniff",
    xFrameOptions: "DENY",
    referrerPolicy: "strict-origin-when-cross-origin",
    permissionsPolicy: { camera: [], microphone: [], geolocation: [], payment: [], usb: [] },
    crossOriginEmbedderPolicy: false,
  });
}
