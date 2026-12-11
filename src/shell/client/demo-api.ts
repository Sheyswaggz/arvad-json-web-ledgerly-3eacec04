import type { QueryClient } from "@tanstack/react-query";
import { syncAppClock } from "./clock";

/** Why the demo refuses a new session: every place is taken, or the visitor's network started its hour's share. */
export type DemoBusyReason = "sessions" | "signups";

/** A refused start: why, and in how many seconds a start may succeed. */
export interface DemoBusy {
  reason: DemoBusyReason;
  retryAfterSeconds: number;
}

/** The demo's answer for this visitor: whether their session exists, its people, and whether a new one may start. */
export interface DemoState {
  started: boolean;
  people: { id: string; name: string; role: string }[];
  admission: { open: true } | ({ open: false } & DemoBusy);
  /** Whether the QA tools are on; the server turns them off whenever production is enabled. */
  tools: boolean;
}

/** What the QA panel shows of the visitor's session. */
export interface DemoToolsState {
  sessionId: string;
  now: string;
  tables: { table: string; rows: number }[];
  rows: { added: number; max: number };
  uploads: { bytes: number; max: number };
}

/** A clock move: a step forward, or the instant to move to (ISO 8601). */
export type ClockMove = { step: "next-morning" | "next-day" } | { at: string };

/** What a clock move ran on the way, each item at its own instant. */
export interface ClockMoved {
  now: string;
  ran: { id: string; at: string }[];
}

/** The query key of the demo state, shared by the sign-in card, the busy page and the demo bar. */
export const DEMO_STATE_KEY = ["demo-state"] as const;

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw Object.assign(new Error(`${res.status}`), { status: res.status });
  return (await res.json()) as T;
}

const isBusy = (body: unknown): body is DemoBusy & { error: "demo-busy" } =>
  typeof body === "object" && body !== null && (body as { error?: unknown }).error === "demo-busy";

export const demoApi = {
  state: () => fetch("/api/demo/state").then((r) => json<DemoState>(r)),
  /** Starts the visitor's demo copy; a refusal at a cap answers why and when to try again instead of throwing. */
  async start(): Promise<{ started: true } | { started: false; busy: DemoBusy }> {
    const res = await fetch("/api/demo/start", { method: "POST" });
    if (res.ok) return { started: true };
    const body: unknown = await res.json().catch(() => null);
    if (isBusy(body))
      return {
        started: false,
        busy: {
          reason: body.reason,
          retryAfterSeconds: body.retryAfterSeconds,
        },
      };
    throw Object.assign(new Error(`${res.status}`), { status: res.status });
  },
  tools: () => fetch("/api/demo/tools").then((r) => json<DemoToolsState>(r)),
  /** Moves this visitor's demo clock; the server runs every job due on the way before it answers. */
  moveClock: (move: ClockMove) =>
    fetch("/api/demo/clock/advance", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(move),
    }).then((r) => json<ClockMoved>(r)),
};

/** After a clock move: the app clock follows the session's, and every query but the runtime answer reloads. */
export async function afterClockMove(
  moved: ClockMoved,
  queryClient: QueryClient,
  router: { invalidate(): Promise<void> },
) {
  syncAppClock(moved.now);
  // The runtime answer is kept: its clock reading was just replaced by the move's.
  await queryClient.invalidateQueries({
    predicate: (q) => q.queryKey[0] !== "runtime",
  });
  await router.invalidate();
}

/** Whole minutes until a retry, at least one. */
export const retryMinutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));
