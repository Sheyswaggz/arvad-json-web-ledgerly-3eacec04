import { createHmac } from "node:crypto";
import type { z } from "zod";
import { PERMISSIONS } from "../../generated/server-registry";
import {
  fresh,
  sameDigest,
  seconds,
  SIGNATURE_TOLERANCE_S,
  standardKey,
  stripeVerdict,
  verifyWebhook,
} from "./adapters/signing";
import { HOOK_SECRET_ENV } from "./env";
import type { Access, Db, RuntimeContext, Tx } from "./runtime";

/** A webhook acts for the system, as a job does: every permission, every entitlement, no person. */
export const webhookAccess = (workspaceId: string): Access => ({
  workspaceId,
  role: "system",
  permissions: new Set(PERMISSIONS),
  entitlements: "all",
  limits: new Map(),
});

/** The largest body a webhook may take; a handler declares its own limit at or under it. */
export const HOOK_MAX_BYTES = 1024 * 1024;
const HOOK_ID = /^[a-z][a-z0-9-]{0,39}$/;
const HEADER = /^[a-z0-9-]{1,64}$/;
const FIELD = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
const EVENT_ID = /^[A-Za-z0-9._:-]{1,128}$/;

/**
 * The variable a webhook's secrets come from: an operator's HOOK_* variable, or the payments provider's signing
 * secret for the shell's own payments webhook. A variable may hold several secrets separated by spaces, and a
 * signature under any one of them passes, so a secret rotates by adding the new one, moving the sender to it,
 * then removing the old one.
 */
export type WebhookSecretEnv = `HOOK_${string}` | "STRIPE_WEBHOOK_SECRET";

/** An HMAC of the raw body alone, in a header the sender names. */
interface BodyHmac {
  /** The request header holding the signature, in lower case. */
  header: string;
  /** The HMAC's hash. */
  algorithm: "sha256" | "sha512";
  /** How the header writes the digest. */
  encoding: "hex" | "base64";
  /** Text before the digest in the header, such as `sha256=`. */
  prefix?: string;
}

/**
 * How a webhook proves it came from its sender and when it was sent, one preset per signing scheme. Every preset
 * but `body-only` signs a timestamp, and a request whose timestamp lies more than 300 seconds from the server's
 * clock is refused, so a captured request replayed once its event record is pruned fails its signature check.
 *
 * - `standard`: Standard Webhooks (`webhook-id`, `webhook-timestamp`, `webhook-signature: v1,<base64>` over
 *   `<id>.<timestamp>.<body>`, the secret written `whsec_<base64>`).
 * - `stripe`: `Stripe-Signature: t=<seconds>,v1=<hex>` over `<t>.<body>`.
 * - `slack`: `X-Slack-Signature: v0=<hex>` over `v0:<X-Slack-Request-Timestamp>:<body>`.
 * - `body-timestamp`: an HMAC of the body in the named header, the time in a top-level field of the signed body
 *   (Linear's `webhookTimestamp`), within the declared tolerance.
 * - `body-only`: an HMAC of the body and no timestamp (GitHub); its hook must keep its event records for good.
 */
export type WebhookSignature =
  | { preset: "standard" | "stripe" | "slack"; secretEnv: WebhookSecretEnv }
  | (BodyHmac & {
      preset: "body-timestamp";
      secretEnv: WebhookSecretEnv;
      /** The body's top-level field holding the time the sender signed the event at. */
      timestampField: string;
      /** Whether that field counts seconds or milliseconds since the epoch. */
      timestampUnit: "s" | "ms";
      /** How far that time may sit from the server's clock, in whole seconds, at most 300. */
      toleranceS: number;
    })
  | (BodyHmac & { preset: "body-only"; secretEnv: WebhookSecretEnv });

/** Work a handler leaves for after its transaction commits, such as a call to another service; it runs once. */
export type AfterCommit = () => Promise<void>;

/** One inbound webhook, served at POST /inbound/<id> on the inbound listener in production. */
export interface WebhookDefinition<T> {
  /** The path segment: lower case letters, digits and dashes. */
  id: string;
  signature: WebhookSignature;
  /** The largest body taken, in bytes, at most HOOK_MAX_BYTES. */
  maxBytes: number;
  /**
   * `keep`: the event records are never pruned, so a repeat at any age is acknowledged unrun; a `body-only` hook
   * must declare it, since nothing else stops a replay. Unset, records are pruned after the senders' retry window.
   */
  records?: "keep";
  /** The body's schema; a body it refuses never reaches the handler. */
  body: z.ZodType<T>;
  /** The sender's id for the event, from the body or a signed header: a second delivery of it is not run. */
  eventId: (body: T, headers: Headers) => string;
  /** The workspace the event belongs to, read from the body (and the app's tables); null for none. */
  workspace: (body: T, db: Db) => Promise<string | null> | string | null;
  /**
   * `refuse` (the default): an event naming no workspace, or one that does not exist, answers 422. `acknowledge`:
   * it answers 200 and nothing runs or is recorded, for a sender whose events include ones the app does not track.
   */
  noWorkspace?: "refuse" | "acknowledge";
  /** Runs once per event as the system in that workspace; its writes go through `tx`, so they commit with the event's record. */
  run: (rt: RuntimeContext, tx: Tx, body: T) => Promise<void | AfterCommit>;
}

/** An event whose body the handler's schema took. */
export interface AcceptedEvent {
  eventId: string;
  workspace: (db: Db) => Promise<string | null>;
  run: (rt: RuntimeContext, tx: Tx) => Promise<void | AfterCommit>;
}

/** A webhook as the shell serves it, its body type closed over. */
export interface Webhook {
  readonly id: string;
  readonly signature: WebhookSignature;
  readonly maxBytes: number;
  readonly records: "keep" | "prune";
  readonly noWorkspace: "refuse" | "acknowledge";
  /** The handler's view of a parsed body, or null when its schema refuses it. */
  readonly accept: (json: unknown, headers: Headers) => AcceptedEvent | null;
}

/** Checks a webhook against the contract where it is written. */
export function defineWebhook<T>(hook: WebhookDefinition<T>): Webhook {
  return {
    id: hook.id,
    signature: hook.signature,
    maxBytes: hook.maxBytes,
    records: hook.records ?? "prune",
    noWorkspace: hook.noWorkspace ?? "refuse",
    accept: (json, headers) => {
      const parsed = hook.body.safeParse(json);
      if (!parsed.success) return null;
      const body = parsed.data;
      return {
        eventId: hook.eventId(body, headers),
        workspace: async (db) => hook.workspace(body, db),
        run: (rt, tx) => hook.run(rt, tx, body),
      };
    },
  };
}

const SECRET_ENV = /^(HOOK_[A-Z0-9_]{1,60}|STRIPE_WEBHOOK_SECRET)$/;
const PRESETS = new Set(["standard", "stripe", "slack", "body-timestamp", "body-only"]);

/** What is wrong with a list of webhooks, one line each; the server refuses to start on any. */
export function hookProblems(hooks: readonly Webhook[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const h of hooks) {
    const sig = h.signature;
    if (!HOOK_ID.test(h.id))
      out.push(`webhook ${h.id}: the id takes lower case letters, digits and dashes`);
    if (seen.has(h.id)) out.push(`webhook ${h.id}: the id is declared twice`);
    seen.add(h.id);
    if (!PRESETS.has(sig.preset))
      out.push(`webhook ${h.id}: the signature preset must be one of ${[...PRESETS].join(", ")}`);
    if (!SECRET_ENV.test(sig.secretEnv))
      out.push(`webhook ${h.id}: the secret's name must match ${HOOK_SECRET_ENV.source}`);
    if ((sig.preset === "body-timestamp" || sig.preset === "body-only") && !HEADER.test(sig.header))
      out.push(`webhook ${h.id}: the signature header must be a lower case header name`);
    if (sig.preset === "body-timestamp") {
      if (!FIELD.test(sig.timestampField))
        out.push(`webhook ${h.id}: the timestamp field must be a top-level field name`);
      if (
        !Number.isInteger(sig.toleranceS) ||
        sig.toleranceS < 1 ||
        sig.toleranceS > SIGNATURE_TOLERANCE_S
      )
        out.push(
          `webhook ${h.id}: the timestamp tolerance must be a whole number of seconds from 1 to ${SIGNATURE_TOLERANCE_S}`,
        );
    }
    if (sig.preset === "body-only" && h.records !== "keep")
      out.push(
        `webhook ${h.id}: a body-only signature signs no timestamp, so the hook must declare records: "keep"`,
      );
    if (!Number.isInteger(h.maxBytes) || h.maxBytes < 1 || h.maxBytes > HOOK_MAX_BYTES)
      out.push(`webhook ${h.id}: maxBytes must be a whole number from 1 to ${HOOK_MAX_BYTES}`);
  }
  return out;
}

/** What is wrong with the configured secrets of a list of webhooks; a Standard Webhooks secret must decode. */
export function secretProblems(
  hooks: readonly Webhook[],
  secrets: Readonly<Record<string, readonly string[]>>,
): string[] {
  const out: string[] = [];
  for (const h of hooks)
    if (h.signature.preset === "standard")
      for (const secret of secrets[h.signature.secretEnv] ?? [])
        try {
          standardKey(secret);
        } catch (e) {
          out.push(`${h.signature.secretEnv}: ${(e as Error).message}`);
        }
  return out;
}

/** The outcome of a signature check: a match, no match, or a match whose signed time lies outside the tolerance. */
export type Verdict = "ok" | "bad-signature" | "stale";

function bodyHmacMatches(
  sig: BodyHmac,
  secrets: readonly string[],
  body: Uint8Array,
  header: string | null,
): boolean {
  const prefix = sig.prefix ?? "";
  if (!header?.startsWith(prefix)) return false;
  const given = Buffer.from(header.slice(prefix.length).trim(), sig.encoding);
  return secrets.some((secret) =>
    sameDigest(given, createHmac(sig.algorithm, secret).update(body).digest()),
  );
}

/** The signed time in a body-timestamp hook's body, in seconds, or null when the field holds none. */
function bodyTimestamp(body: Uint8Array, field: string, unit: "s" | "ms"): number | null {
  try {
    const json: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
    const value =
      typeof json === "object" && json !== null && !Array.isArray(json)
        ? (json as Record<string, unknown>)[field]
        : undefined;
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    return unit === "ms" ? value / 1000 : value;
  } catch {
    return null;
  }
}

/**
 * Checks a request's signature over its raw body with each of the hook's secrets, in constant time, then its
 * signed timestamp against `now`. A signature that matches with a timestamp outside the tolerance is `stale`.
 */
export function verifySignature(
  sig: WebhookSignature,
  secrets: readonly string[],
  body: Uint8Array,
  headers: Headers,
  now: Date,
): Verdict {
  switch (sig.preset) {
    case "standard":
      return verifyWebhook(
        secrets,
        {
          id: headers.get("webhook-id"),
          timestamp: headers.get("webhook-timestamp"),
          signature: headers.get("webhook-signature"),
        },
        body,
        now,
      );
    case "stripe":
      return stripeVerdict(secrets, headers.get("stripe-signature"), body, now);
    case "slack": {
      const timestamp = seconds(headers.get("x-slack-request-timestamp"));
      const header = headers.get("x-slack-signature") ?? "";
      if (timestamp === null || !/^v0=[0-9a-f]{64}$/.test(header)) return "bad-signature";
      const given = Buffer.from(header.slice(3), "hex");
      const matched = secrets.some((secret) =>
        sameDigest(
          given,
          createHmac("sha256", secret).update(`v0:${timestamp}:`).update(body).digest(),
        ),
      );
      if (!matched) return "bad-signature";
      return fresh(timestamp, now) ? "ok" : "stale";
    }
    case "body-timestamp": {
      if (!bodyHmacMatches(sig, secrets, body, headers.get(sig.header))) return "bad-signature";
      const timestamp = bodyTimestamp(body, sig.timestampField, sig.timestampUnit);
      return timestamp !== null && fresh(timestamp, now, sig.toleranceS) ? "ok" : "stale";
    }
    case "body-only":
      return bodyHmacMatches(sig, secrets, body, headers.get(sig.header)) ? "ok" : "bad-signature";
  }
}

/** The handler's view of the body; a schema or event id that throws refuses the body like a schema mismatch. */
export function acceptOrNull(hook: Webhook, json: unknown, headers: Headers): AcceptedEvent | null {
  try {
    const event = hook.accept(json, headers);
    return event && EVENT_ID.test(event.eventId) ? event : null;
  } catch {
    return null;
  }
}

/** The ids of the hooks whose event records are never pruned. */
export const keptHookIds = (hooks: readonly Webhook[]): string[] =>
  hooks.filter((h) => h.records === "keep").map((h) => h.id);
