import { Hono } from "hono";
import { rateClass } from "./guard";

/** A readiness check: resolves when the part it names can serve, throws or hangs when it cannot. */
export type ReadinessCheck = () => Promise<void>;

export interface HealthOptions {
  /** By name (`database`, `migrations`, `demo`); every one must pass for the process to be ready. */
  checks: Readonly<Record<string, ReadinessCheck>>;
  /** By name, readings the readiness answer carries beside its checks without deciding it, such as the demo's memory pressure. */
  reports?: Readonly<Record<string, () => Promise<string>>>;
  /** True once the process is stopping: it answers live but no longer ready, so no new traffic is sent to it. */
  draining: () => boolean;
  /** How long one check may take before it counts as failed. */
  timeoutMs?: number;
  rateLimitMultiplier?: number;
}

type CheckResult = "ok" | "failed" | "timeout";

/**
 * GET /healthz: liveness, which touches nothing, so a slow database never gets the process restarted.
 * GET /healthz?ready=1: readiness, 200 only when every check passes and the process is not stopping, else 503.
 * Answers are never cached and carry no detail beyond each check's outcome; a failure's cause goes to the log.
 * Probes get a rate counter of their own, so API traffic from one address never starves its probes.
 */
export function healthRoutes(options: HealthOptions): Hono {
  const timeoutMs = options.timeoutMs ?? 2_000;
  // Concurrent probes share one round of checks, so a burst of them costs the database one query per check.
  let inFlight: Promise<Record<string, CheckResult>> | null = null;
  const runChecks = async (): Promise<Record<string, CheckResult>> => {
    const entries = await Promise.all(
      Object.entries(options.checks).map(async ([name, check]): Promise<[string, CheckResult]> => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const timeout = new Promise<CheckResult>(
          (resolve) => (timer = setTimeout(() => resolve("timeout"), timeoutMs)),
        );
        const outcome = check().then(
          (): CheckResult => "ok",
          (error: unknown): CheckResult => {
            console.error(`healthz: ${name}:`, error instanceof Error ? error.message : error);
            return "failed";
          },
        );
        try {
          return [name, await Promise.race([outcome, timeout])];
        } finally {
          clearTimeout(timer);
        }
      }),
    );
    return Object.fromEntries(entries);
  };
  const app = new Hono();
  app.use("/healthz", rateClass("default", options.rateLimitMultiplier ?? 1));
  app.get("/healthz", async (c) => {
    c.header("cache-control", "no-store");
    if (c.req.query("ready") === undefined) return c.json({ status: "live" });
    if (options.draining()) return c.json({ status: "draining" }, 503);
    inFlight ??= runChecks().finally(() => (inFlight = null));
    const [checks, reports] = await Promise.all([
      inFlight,
      options.reports &&
        Promise.all(
          Object.entries(options.reports).map(
            async ([name, read]) => [name, await read().catch(() => "failed")] as const,
          ),
        ).then(Object.fromEntries),
    ]);
    const ready = Object.values(checks).every((r) => r === "ok");
    return c.json(
      { status: ready ? "ready" : "not-ready", checks, ...(reports ? { reports } : {}) },
      ready ? 200 : 503,
    );
  });
  return app;
}
