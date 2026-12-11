import { hkdfSync, randomBytes } from "node:crypto";
import { readAdapterKeys, type AdapterKeys } from "./adapters/keys";

export type AppMode = "demo" | "production";
export type OAuthProviderId = "google" | "github" | "microsoft" | "apple";
const OAUTH_PROVIDERS: readonly OAuthProviderId[] = ["google", "github", "microsoft", "apple"];

/** The environment variables holding inbound webhook secrets: HOOK_ then capitals, digits or underscores. */
export const HOOK_SECRET_ENV = /^HOOK_[A-Z0-9_]{1,60}$/;
/** The shortest secret a HOOK_* variable may hold, so a placeholder never ships. */
export const HOOK_SECRET_MIN_LENGTH = 32;

/** The listener inbound webhooks and payment events arrive on, apart from the one browsers use. */
export interface InboundListener {
  /** The port it listens on (INBOUND_PORT), never the app's own. */
  port: number;
  /** The origin senders post to (INBOUND_ORIGIN), on a host name other than the app's, so no browser cookie of the app reaches it. */
  origin: string;
}

export interface ServerEnv {
  modes: AppMode[];
  origin: string;
  /** The port browsers reach the app on (PORT). Default 3000. */
  port: number;
  /** The inbound listener; null when INBOUND_PORT and INBOUND_ORIGIN are unset, and then nothing takes inbound requests. */
  inbound: InboundListener | null;
  /** By HOOK_* variable, the secrets it holds, separated by spaces in the value; an unset or empty variable is absent. */
  hookSecrets: Readonly<Record<string, readonly string[]>>;
  databaseUrl: string | null;
  authSecret: string;
  trustedProxyHops: number;
  /** Scales every rate class and Better Auth's limits; QA's browser runs share one address. Default 1. */
  rateLimitMultiplier: number;
  /** Where production keeps uploaded files (STORAGE_DIR); the demo keeps them in memory. */
  storageDir: string;
  /** How long a stop signal waits for in-flight requests and running jobs before closing what is left (SHUTDOWN_TIMEOUT_MS). */
  shutdownTimeoutMs: number;
  /** Adapter keys; an adapter without its keys holds its messages in the outbox. */
  adapters: AdapterKeys & {
    smtpUrl: string | null;
    mailFrom: string;
    oauth: Partial<Record<OAuthProviderId, { clientId: string; clientSecret: string }>>;
  };
  demo: {
    /** The most demo sessions held at once (DEMO_MAX_SESSIONS). */
    maxSessions: number;
    /** The demo worker's memory ceiling (DEMO_MAX_RSS_MB): past it, the least recently used sessions are evicted. */
    maxRssMb: number;
    /** New demo sessions one client address may start in an hour (DEMO_SIGNUPS_PER_IP_HOUR), before the rate multiplier. */
    signupsPerIpHour: number;
    /** Rows a session may hold beyond its seed copy (DEMO_MAX_ROWS); a write past it is refused. */
    maxRows: number;
    /** Bytes of uploads one session may hold (DEMO_MAX_UPLOAD_BYTES). */
    maxUploadBytes: number;
    /** Minutes without a request after which a demo session is evicted (DEMO_IDLE_EVICT_MINUTES). */
    idleEvictMinutes: number;
    /** `realtime`: the demo clock follows wall time from the boot instant; `frozen`: it moves only through the demo tools. */
    clock: "realtime" | "frozen";
    /** The QA tools (DEMO_TOOLS=1); always off when production is enabled, so no visitor of a live app moves a clock. */
    tools: boolean;
  };
}

const MODE_SETS: Record<string, AppMode[]> = {
  demo: ["demo"],
  production: ["production"],
  "production,demo": ["production", "demo"],
};

/** A whole number of at least `min`, or `fallback` when unset; anything else stops the server at start. */
function whole(name: string, raw: string | undefined, fallback: number, min: number): number {
  if (!raw) return fallback;
  const value = Number(raw);
  if (!/^\d+$/.test(raw.trim()) || !Number.isSafeInteger(value) || value < min)
    throw new Error(`${name} must be a whole number, ${min} or more`);
  return value;
}

/** The secrets of every HOOK_* variable set; a secret under HOOK_SECRET_MIN_LENGTH characters stops the server. */
function readHookSecrets(env: NodeJS.ProcessEnv): Record<string, readonly string[]> {
  const out: Record<string, readonly string[]> = {};
  for (const [name, value] of Object.entries(env)) {
    if (!HOOK_SECRET_ENV.test(name) || !value?.trim()) continue;
    const secrets = value.trim().split(/\s+/);
    if (secrets.some((s) => s.length < HOOK_SECRET_MIN_LENGTH))
      throw new Error(`${name}: each secret must be at least ${HOOK_SECRET_MIN_LENGTH} characters`);
    out[name] = secrets;
  }
  return out;
}

/** The inbound listener from INBOUND_PORT and INBOUND_ORIGIN, set together, in production, on a host of its own. */
function readInbound(
  env: NodeJS.ProcessEnv,
  production: boolean,
  port: number,
  origin: string,
): InboundListener | null {
  const rawPort = env.INBOUND_PORT || "";
  const rawOrigin = env.INBOUND_ORIGIN || "";
  if (!rawPort && !rawOrigin) return null;
  if (!rawPort || !rawOrigin)
    throw new Error("INBOUND_PORT and INBOUND_ORIGIN are set together or not at all");
  if (!production)
    throw new Error(
      "the inbound listener serves production only; unset INBOUND_PORT and INBOUND_ORIGIN",
    );
  const inboundPort = whole("INBOUND_PORT", rawPort, 0, 1);
  if (inboundPort > 65_535) throw new Error("INBOUND_PORT must be a port number, 1 to 65535");
  if (inboundPort === port) throw new Error("INBOUND_PORT must differ from PORT");
  let url: URL;
  try {
    url = new URL(rawOrigin);
  } catch {
    throw new Error("INBOUND_ORIGIN must be an origin such as https://hooks.example.com");
  }
  if (!/^https?:$/.test(url.protocol) || url.origin !== rawOrigin.replace(/\/$/, ""))
    throw new Error(
      "INBOUND_ORIGIN must be an origin such as https://hooks.example.com, with no path",
    );
  // Browsers send a host's cookies to every port on it, so only a separate host name keeps them away.
  if (url.hostname === new URL(origin).hostname)
    throw new Error("INBOUND_ORIGIN must be on a host name other than APP_ORIGIN's");
  return { port: inboundPort, origin: url.origin };
}

/** The only reader of process.env; module code receives a RuntimeContext instead. An empty value counts as unset. */
export function readEnv(env: NodeJS.ProcessEnv = process.env): ServerEnv {
  const modes = MODE_SETS[env.APP_MODES || "demo"];
  if (!modes) throw new Error(`APP_MODES must be one of ${Object.keys(MODE_SETS).join(", ")}`);
  const production = modes.includes("production");
  const databaseUrl = env.DATABASE_URL || null;
  if (production && !databaseUrl) throw new Error("DATABASE_URL is required in production mode");
  // A demo alone keeps no session past its process, so without a configured secret it signs with one made at boot.
  const authSecret = env.BETTER_AUTH_SECRET || (production ? "" : randomBytes(32).toString("hex"));
  if (authSecret.length < 32) throw new Error("BETTER_AUTH_SECRET must be at least 32 characters");
  const shutdownTimeoutMs = Number(env.SHUTDOWN_TIMEOUT_MS || 10_000);
  if (!Number.isFinite(shutdownTimeoutMs) || shutdownTimeoutMs < 0)
    throw new Error("SHUTDOWN_TIMEOUT_MS must be a number of milliseconds, 0 or more");
  const origin = env.APP_ORIGIN || "http://localhost:3000";
  const port = whole("PORT", env.PORT, 3000, 1);
  return {
    modes,
    origin,
    port,
    inbound: readInbound(env, production, port, origin),
    hookSecrets: readHookSecrets(env),
    databaseUrl,
    authSecret,
    trustedProxyHops: Number(env.APP_TRUSTED_PROXY_HOPS || 0),
    rateLimitMultiplier: Math.max(1, Number(env.RATE_LIMIT_MULTIPLIER || 1)),
    storageDir: env.STORAGE_DIR || `${process.cwd()}/storage`,
    shutdownTimeoutMs,
    adapters: {
      smtpUrl: env.SMTP_URL || null,
      mailFrom: env.MAIL_FROM || "no-reply@localhost",
      // OAUTH_<PROVIDER>_CLIENT_ID and _CLIENT_SECRET; a provider without both stays off.
      oauth: Object.fromEntries(
        OAUTH_PROVIDERS.flatMap((p) => {
          const id = env[`OAUTH_${p.toUpperCase()}_CLIENT_ID`];
          const secret = env[`OAUTH_${p.toUpperCase()}_CLIENT_SECRET`];
          return id && secret ? [[p, { clientId: id, clientSecret: secret }]] : [];
        }),
      ),
      ...readAdapterKeys(env),
    },
    demo: {
      maxSessions: whole("DEMO_MAX_SESSIONS", env.DEMO_MAX_SESSIONS, 50, 1),
      maxRssMb: whole("DEMO_MAX_RSS_MB", env.DEMO_MAX_RSS_MB, 1536, 64),
      signupsPerIpHour: whole("DEMO_SIGNUPS_PER_IP_HOUR", env.DEMO_SIGNUPS_PER_IP_HOUR, 20, 1),
      maxRows: whole("DEMO_MAX_ROWS", env.DEMO_MAX_ROWS, 5000, 1),
      maxUploadBytes: whole(
        "DEMO_MAX_UPLOAD_BYTES",
        env.DEMO_MAX_UPLOAD_BYTES,
        25 * 1024 * 1024,
        0,
      ),
      idleEvictMinutes: whole("DEMO_IDLE_EVICT_MINUTES", env.DEMO_IDLE_EVICT_MINUTES, 30, 1),
      clock: env.DEMO_CLOCK === "frozen" ? "frozen" : "realtime",
      tools: !production && env.DEMO_TOOLS === "1",
    },
  };
}

/** One secret per mode, so a demo cookie never verifies in production. */
export function modeSecret(base: string, mode: AppMode): string {
  return Buffer.from(hkdfSync("sha256", base, "", `app-auth-${mode}`, 32)).toString("hex");
}
