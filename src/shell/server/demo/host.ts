import { Worker } from "node:worker_threads";
import type { ServerEnv } from "../env";
import type { MemoryPressure } from "./caps";
import {
  toForwarded,
  type ForwardedResponse,
  type HostMessage,
  type WorkerMessage,
} from "./protocol";

/** Runs the demo in a worker thread so its PGlite never blocks the production event loop. */
export async function startDemoHost(env: ServerEnv, migrationsDir: string) {
  const worker = new Worker(new URL("./demo-worker.js", import.meta.url), {
    workerData: { env, migrationsDir },
  });
  await new Promise<void>((resolve, reject) => {
    worker.once("message", () => resolve());
    worker.once("error", reject);
  });
  let next = 0;
  const responses = new Map<number, (r: ForwardedResponse) => void>();
  const clocks = new Map<number, (now: string) => void>();
  const pressures = new Map<number, (p: MemoryPressure) => void>();
  worker.on("message", (m: WorkerMessage) => {
    if (m.kind === "response") {
      responses.get(m.id)?.(m);
      responses.delete(m.id);
    } else if (m.kind === "now") {
      clocks.get(m.id)?.(m.now);
      clocks.delete(m.id);
    } else if (m.kind === "pressure") {
      pressures.get(m.id)?.({ over: m.over, usedMb: m.usedMb, capMb: m.capMb });
      pressures.delete(m.id);
    }
  });
  return {
    async fetch(req: Request): Promise<Response> {
      const f = await toForwarded(next++, req);
      const r = await new Promise<ForwardedResponse>((resolve) => {
        responses.set(f.id, resolve);
        worker.postMessage({ kind: "request", request: f }, f.body ? [f.body] : []);
      });
      return new Response(r.status === 204 ? null : r.body, {
        status: r.status,
        headers: r.headers,
      });
    },
    /** Ends the worker, waiting at most `ms`; demo sessions live only in its memory, so nothing needs saving. */
    async stop(ms: number): Promise<void> {
      await Promise.race([
        worker.terminate(),
        new Promise((resolve) => setTimeout(resolve, ms).unref()),
      ]);
    },
    /** The worker's memory against its ceiling, for readiness: past it, the worker evicts and refuses new sessions. */
    pressure(): Promise<MemoryPressure> {
      const id = next++;
      return new Promise((resolve) => {
        pressures.set(id, resolve);
        worker.postMessage({ kind: "pressure", id } satisfies HostMessage);
      });
    },
    /** The clock of the request's demo session, read from the worker, which owns every session's clock. */
    now(req?: Request): Promise<Date> {
      const id = next++;
      return new Promise((resolve) => {
        clocks.set(id, (iso) => resolve(new Date(iso)));
        worker.postMessage({
          kind: "now",
          id,
          cookie: req?.headers.get("cookie") ?? null,
        } satisfies HostMessage);
      });
    },
  };
}
