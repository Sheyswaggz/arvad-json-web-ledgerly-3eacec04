import type { MemoryPressure } from "./caps";

export interface ForwardedRequest {
  id: number;
  method: string;
  url: string;
  headers: [string, string][];
  body: ArrayBuffer | null;
}

export interface ForwardedResponse {
  id: number;
  status: number;
  headers: [string, string][];
  /** A buffered body, or a transferred stream for `text/event-stream`. */
  body: ArrayBuffer | ReadableStream<Uint8Array>;
}

export type HostMessage =
  | { kind: "request"; request: ForwardedRequest }
  /** The clock of the demo session the cookie names; the boot instant without one. */
  | { kind: "now"; id: number; cookie: string | null }
  /** The worker's memory against DEMO_MAX_RSS_MB, measured when asked. */
  | { kind: "pressure"; id: number };

export type WorkerMessage =
  | { kind: "ready" }
  | ({ kind: "response" } & ForwardedResponse)
  | { kind: "now"; id: number; now: string }
  | ({ kind: "pressure"; id: number } & MemoryPressure);

export async function toForwarded(id: number, req: Request): Promise<ForwardedRequest> {
  const body = req.method === "GET" || req.method === "HEAD" ? null : await req.arrayBuffer();
  return { id, method: req.method, url: req.url, headers: [...req.headers], body };
}

export function fromForwarded(f: ForwardedRequest): Request {
  return new Request(f.url, { method: f.method, headers: f.headers, body: f.body });
}
