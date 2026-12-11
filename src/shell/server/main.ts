import { serve } from "@hono/node-server";
import { readFileSync } from "node:fs";
import type { Server } from "node:http";
import { fileURLToPath } from "node:url";
import { startDemoHost } from "./demo/host";
import { readEnv } from "./env";
import { createProductionApp } from "./production";
import { createServerApp } from "./server-app";
import { createStreamTracker, drain, onStopSignals } from "./shutdown";

const env = readEnv();
const migrationsDir = fileURLToPath(new URL("../../migrations", import.meta.url));
const clientDir = fileURLToPath(new URL("../client", import.meta.url));
/** The SPA document; each response carries its own CSP nonce, read by React Aria from the csp-nonce meta tag. */
const indexHtml = readFileSync(`${clientDir}/index.html`, "utf8");
let draining = false;
const production = env.modes.includes("production")
  ? await createProductionApp(env, migrationsDir, () => draining)
  : null;
const demo = env.modes.includes("demo") ? await startDemoHost(env, migrationsDir) : null;

// Inbound webhooks get a listener of their own, reached on another host name; browsers never reach it with cookies.
const listener = env.inbound;
const inbound =
  listener && production?.inbound
    ? (serve({ fetch: production.inbound.fetch, port: listener.port }, () =>
        console.log(`inbound webhooks on ${listener.port} (${listener.origin})`),
      ) as Server)
    : null;

const streams = createStreamTracker();
const app = createServerApp({
  env,
  production: production && {
    ...production,
    checks: {
      ...production.checks,
      ...(inbound
        ? {
            inbound: async () => {
              if (!inbound.listening) throw new Error("the inbound listener is not listening");
            },
          }
        : {}),
    },
  },
  demo,
  indexHtml,
  clientDir,
  streams,
  draining: () => draining,
});

const server = serve({ fetch: app.fetch, port: env.port }, () =>
  console.log(`listening on ${env.port} (${env.modes.join(", ")})`),
) as Server;

onStopSignals(async (signal) => {
  draining = true;
  console.log(`${signal}: stopping; requests in flight get ${env.shutdownTimeoutMs} ms`);
  const result = await drain({
    servers: inbound ? [server, inbound] : [server],
    streams,
    timeoutMs: env.shutdownTimeoutMs,
    alongside: production
      ? [{ name: "production jobs", run: (ms) => production.stopJobs(ms) }]
      : [],
    after: [
      ...(demo ? [{ name: "demo worker", run: (ms: number) => demo.stop(ms) }] : []),
      ...(production ? [{ name: "database pool", run: () => production.close() }] : []),
    ],
  });
  console.log(
    `stopped${result.forced ? " (open connections closed at the timeout)" : ""}${result.failed.length ? `; not stopped cleanly: ${result.failed.join(", ")}` : ""}`,
  );
});
