import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The headers on every outgoing webhook delivery, in the Standard Webhooks format (standardwebhooks.com): the
 * delivery's id, the whole seconds since the epoch it was signed at, and `v1,` with the base64 HMAC-SHA256 of
 * `<id>.<timestamp>.<body>`, keyed with the bytes of the `whsec_` secret. `webhook-event` names the event's type
 * and is not signed. A receiver's Standard Webhooks library verifies a delivery with the same secret string.
 */
export const WEBHOOK_HEADERS = {
  id: "webhook-id",
  event: "webhook-event",
  timestamp: "webhook-timestamp",
  signature: "webhook-signature",
} as const;

/** How far a signed timestamp may sit from the receiver's clock: five minutes. */
export const SIGNATURE_TOLERANCE_S = 300;

const SECRET_PREFIX = "whsec_";
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/**
 * The HMAC key a Standard Webhooks secret encodes: `whsec_` and the base64 of 24 to 64 bytes. Any other value
 * throws, since a receiver's library decodes the same string and would never match a key read another way.
 */
export function standardKey(secret: string): Buffer {
  const encoded = secret.startsWith(SECRET_PREFIX) ? secret.slice(SECRET_PREFIX.length) : "";
  const key = BASE64.test(encoded) ? Buffer.from(encoded, "base64") : null;
  if (!key || key.toString("base64").replace(/=+$/, "") !== encoded.replace(/=+$/, ""))
    throw new Error("a Standard Webhooks secret is whsec_ and the base64 of its key");
  if (key.length < 24 || key.length > 64)
    throw new Error("a Standard Webhooks secret's key is 24 to 64 bytes");
  return key;
}

/** The HMAC-SHA256 of the parts in order, the body as its raw bytes. */
const hmac = (key: string | Buffer, ...parts: (string | Uint8Array)[]) => {
  const h = createHmac("sha256", key);
  for (const p of parts) h.update(p);
  return h.digest();
};

/** Compares two digests in constant time; digests of different lengths, or empty ones, never match. */
export function sameDigest(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

/** Whether `timestamp` (whole seconds) lies within the tolerance of `now`. */
export const fresh = (timestamp: number, now: Date, toleranceS = SIGNATURE_TOLERANCE_S) =>
  Math.abs(now.getTime() / 1000 - timestamp) <= toleranceS;

/** A whole number of seconds written in decimal digits only, or null. */
export function seconds(value: string | null | undefined): number | null {
  if (!value || !/^\d{1,12}$/.test(value)) return null;
  return Number(value);
}

/** The `webhook-signature` value for one delivery. */
export function signWebhook(secret: string, id: string, timestamp: number, body: string): string {
  return `v1,${hmac(standardKey(secret), `${id}.${timestamp}.`, body).toString("base64")}`;
}

/**
 * Whether a delivery's id, timestamp and signature headers match its raw body under one of the secrets and lie
 * within the tolerance of `now`. The signature header lists one or more space-separated `v1,<base64>` entries
 * (one per active secret while the sender rotates); any one may match, and entries of other versions are ignored.
 */
export function verifyWebhook(
  secrets: string | readonly string[],
  headers: {
    id: string | null;
    timestamp: string | null;
    signature: string | null;
  },
  body: string | Uint8Array,
  now: Date,
): "ok" | "bad-signature" | "stale" {
  const timestamp = seconds(headers.timestamp);
  if (!headers.signature || !headers.id || timestamp === null) return "bad-signature";
  const given = headers.signature
    .split(" ")
    .filter((s) => s.startsWith("v1,"))
    .map((s) => Buffer.from(s.slice(3), "base64"));
  const matched = (typeof secrets === "string" ? [secrets] : secrets).some((secret) => {
    const want = hmac(standardKey(secret), `${headers.id}.${timestamp}.`, body);
    return given.some((g) => sameDigest(g, want));
  });
  if (!matched) return "bad-signature";
  return fresh(timestamp, now) ? "ok" : "stale";
}

/**
 * Whether a payments provider's `Stripe-Signature` header (`t=<seconds>,v1=<hex>[,v1=<hex>]`) signs the raw body:
 * HMAC-SHA256 keyed with the endpoint's signing secret over `<t>.<body>`, within the tolerance of `now`. Any one
 * `v1` entry may match, since the provider sends one per active secret while a secret is rolled.
 */
export function verifyStripeSignature(
  secret: string,
  header: string | null,
  body: string | Uint8Array,
  now: Date,
): boolean {
  return stripeVerdict([secret], header, body, now) === "ok";
}

/** `verifyStripeSignature` over several secrets, telling a stale timestamp from a signature that does not match. */
export function stripeVerdict(
  secrets: readonly string[],
  header: string | null,
  body: string | Uint8Array,
  now: Date,
): "ok" | "bad-signature" | "stale" {
  if (!header) return "bad-signature";
  const parts = header.split(",").map((p) => {
    const at = p.indexOf("=");
    return at < 0 ? ["", ""] : [p.slice(0, at).trim(), p.slice(at + 1).trim()];
  });
  const timestamp = seconds(parts.find(([k]) => k === "t")?.[1]);
  if (timestamp === null) return "bad-signature";
  const given = parts
    .filter(([k, v]) => k === "v1" && /^[0-9a-f]{64}$/.test(v!))
    .map(([, v]) => Buffer.from(v!, "hex"));
  const matched = secrets.some((secret) => {
    const want = hmac(secret, `${timestamp}.`, body);
    return given.some((g) => sameDigest(g, want));
  });
  if (!matched) return "bad-signature";
  return fresh(timestamp, now) ? "ok" : "stale";
}

/** A `Stripe-Signature` header for a body, as the provider writes it; the tests' fake provider signs with it. */
export function stripeSignatureHeader(secret: string, timestamp: number, body: string): string {
  return `t=${timestamp},v1=${hmac(secret, `${timestamp}.`, body).toString("hex")}`;
}
