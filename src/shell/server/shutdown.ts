/** The HTTP server calls a drain needs; Node's `http.Server` has them all. */
export interface DrainableServer {
  close(callback: (error?: Error) => void): unknown;
  closeIdleConnections(): void;
  closeAllConnections(): void;
}

/** One part of the process to stop, named for the log. */
export interface StopStep {
  name: string;
  /** Receives the milliseconds left before the drain gives up on it. */
  run: (timeoutMs: number) => Promise<unknown>;
}

export interface DrainPlan {
  /** Every listener: the app's, and the inbound one when it is on. */
  servers: readonly DrainableServer[];
  streams: StreamTracker;
  /** How long in-flight requests and the `alongside` steps may take before connections are closed. */
  timeoutMs: number;
  /** Started with the HTTP drain: work that needs no request to finish first (job runners). */
  alongside: readonly StopStep[];
  /** Run in order once requests and `alongside` are done: what requests used (the demo worker, the pools). */
  after: readonly StopStep[];
  log?: (line: string) => void;
}

export interface DrainResult {
  /** Whether requests were still open at the timeout and their connections were closed. */
  forced: boolean;
  /** The steps that failed or ran past their time. */
  failed: string[];
}

/** Each `after` step gets at least this long, so a drain that used its whole timeout still closes the pools. */
const MIN_STEP_MS = 1_000;
const IDLE_SWEEP_MS = 100;

/** Resolves with "timeout" once `ms` pass, unless `work` settles first; never rejects. */
async function within(work: Promise<unknown>, ms: number): Promise<"done" | "failed" | "timeout"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">(
    (resolve) => (timer = setTimeout(() => resolve("timeout"), ms)),
  );
  try {
    return await Promise.race([
      work.then(
        () => "done" as const,
        () => "failed" as const,
      ),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** The open `text/event-stream` responses, so a drain can end them: they never finish on their own. */
export interface StreamTracker {
  /** The response itself, or for an event stream a copy whose body `closeAll` can end. */
  track(response: Response): Response;
  /** Ends every open stream: the client sees the stream finish and reconnects, to this or another instance. */
  closeAll(): void;
  readonly open: number;
}

export function createStreamTracker(): StreamTracker {
  const open = new Set<() => void>();
  return {
    track(response) {
      if (!response.body || !response.headers.get("content-type")?.startsWith("text/event-stream"))
        return response;
      const reader = response.body.getReader();
      let ended = false;
      let end = () => {};
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          end = () => {
            if (ended) return;
            ended = true;
            open.delete(end);
            controller.close();
            reader.cancel().catch(() => undefined);
          };
          open.add(end);
        },
        async pull(controller) {
          try {
            const chunk = await reader.read();
            if (ended) return;
            if (chunk.done) end();
            else controller.enqueue(chunk.value);
          } catch (error) {
            if (ended) return;
            ended = true;
            open.delete(end);
            controller.error(error);
          }
        },
        cancel(reason) {
          ended = true;
          open.delete(end);
          return reader.cancel(reason);
        },
      });
      return new Response(body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    },
    closeAll() {
      for (const end of [...open]) end();
    },
    get open() {
      return open.size;
    },
  };
}

/**
 * Stops the process's work in order: every listener stops accepting connections, event streams end, in-flight
 * requests and the `alongside` steps get `timeoutMs`, then any connection still open is closed and the `after`
 * steps run in order. Never throws: a step that fails or runs late is logged and named in the result.
 */
export async function drain(plan: DrainPlan): Promise<DrainResult> {
  const log = plan.log ?? ((line: string) => console.log(line));
  const deadline = Date.now() + plan.timeoutMs;
  const failed: string[] = [];
  const settle = async (step: StopStep, ms: number) => {
    const outcome = await within(
      Promise.resolve().then(() => step.run(ms)),
      ms,
    );
    if (outcome !== "done") {
      failed.push(step.name);
      log(`shutdown: ${step.name} ${outcome === "timeout" ? "ran past its time" : "failed"}`);
    }
  };
  const closed = Promise.all(
    plan.servers.map((server) => new Promise<void>((resolve) => server.close(() => resolve()))),
  );
  plan.streams.closeAll();
  // A keep-alive connection becomes idle once its response is sent; close it then, not at the timeout.
  const closeIdle = () => plan.servers.forEach((server) => server.closeIdleConnections());
  const sweep = setInterval(closeIdle, IDLE_SWEEP_MS);
  closeIdle();
  const alongside = Promise.all(plan.alongside.map((step) => settle(step, plan.timeoutMs)));
  const forced = (await within(closed, plan.timeoutMs)) === "timeout";
  clearInterval(sweep);
  if (forced) {
    log("shutdown: requests still open at the timeout; closing their connections");
    plan.servers.forEach((server) => server.closeAllConnections());
    await within(closed, MIN_STEP_MS);
  }
  await alongside;
  for (const step of plan.after) await settle(step, Math.max(MIN_STEP_MS, deadline - Date.now()));
  return { forced, failed };
}

/**
 * Drains on the first SIGTERM or SIGINT and exits 0 when done (1 if `stop` throws); a second signal exits at
 * once with the signal's conventional code (128 + its number).
 */
export function onStopSignals(
  stop: (signal: NodeJS.Signals) => Promise<unknown>,
  exit: (code: number) => void = (code) => process.exit(code),
  target: Pick<NodeJS.Process, "on"> = process,
): void {
  let stopping = false;
  const codes: Partial<Record<NodeJS.Signals, number>> = {
    SIGINT: 130,
    SIGTERM: 143,
  };
  for (const signal of ["SIGTERM", "SIGINT"] as const)
    target.on(signal, () => {
      if (stopping) return exit(codes[signal]!);
      stopping = true;
      void stop(signal).then(
        () => exit(0),
        (error: unknown) => {
          console.error("shutdown failed:", error);
          exit(1);
        },
      );
    });
}
