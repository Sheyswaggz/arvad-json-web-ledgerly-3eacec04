import { ORPCError } from "@orpc/server";
import { sql } from "drizzle-orm";
import type { FileStore } from "../files";
import type { Db, Tx } from "../runtime";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const MB = 1024 * 1024;

/** Why a new demo session is refused: every place is taken, or the visitor's address has started its hour's share. */
export type BusyReason = "sessions" | "signups";

/** Whether a new demo session may start now; when it may not, why and in how many seconds it may. */
export type Admission =
  { open: true } | { open: false; reason: BusyReason; retryAfterSeconds: number };

/** The body of a refused start, which the busy page reads. */
export interface BusyAnswer {
  error: "demo-busy";
  reason: BusyReason;
  retryAfterSeconds: number;
}

/** New sessions per client address within a sliding hour; addresses come from the server's client-IP header. */
export function createSignupLimiter(perHour: number, now: () => number = Date.now) {
  const starts = new Map<string, number[]>();
  const recent = (ip: string) => {
    const cutoff = now() - HOUR;
    const kept = (starts.get(ip) ?? []).filter((at) => at > cutoff);
    if (kept.length > 0) starts.set(ip, kept);
    else starts.delete(ip);
    return kept;
  };
  return {
    /** Milliseconds until `ip` may start another session: 0 when it may now, else until its oldest start in the hour lapses. */
    waitMs(ip: string): number {
      const kept = recent(ip);
      return kept.length < perHour ? 0 : kept[kept.length - perHour]! + HOUR - now();
    },
    record(ip: string) {
      starts.set(ip, [...recent(ip), now()]);
      // Addresses seen once an hour ago would otherwise stay forever.
      if (starts.size > 10_000) for (const key of [...starts.keys()]) recent(key);
    },
  };
}

export interface AdmissionInput {
  /** When each held session last served a request. */
  lastSeen: readonly number[];
  maxSessions: number;
  idleEvictMs: number;
  /** True while the worker's memory is past its ceiling. */
  pressure: boolean;
  /** The visitor's wait from the signup limiter. */
  signupWaitMs: number;
  now: number;
}

/**
 * At the session cap a place opens when the least recently seen session goes idle; the idle sweep runs each minute,
 * so the estimate adds one. Past the memory ceiling the guard evicts within seconds, so a minute is the answer. When
 * more than one limit applies, the longest wait is the answer.
 */
export function admission(input: AdmissionInput): Admission {
  const refusals: { reason: BusyReason; ms: number }[] = [];
  if (input.signupWaitMs > 0) refusals.push({ reason: "signups", ms: input.signupWaitMs });
  if (input.pressure) refusals.push({ reason: "sessions", ms: MINUTE });
  if (input.lastSeen.length >= input.maxSessions) {
    const oldest = Math.min(...input.lastSeen);
    refusals.push({
      reason: "sessions",
      ms: Math.max(MINUTE, oldest + input.idleEvictMs + MINUTE - input.now),
    });
  }
  if (refusals.length === 0) return { open: true };
  const longest = refusals.reduce((a, b) => (b.ms > a.ms ? b : a));
  return {
    open: false,
    reason: longest.reason,
    retryAfterSeconds: Math.ceil(longest.ms / 1000),
  };
}

/** The demo worker's memory: what it reports and whether it is past the ceiling. */
export interface MemoryPressure {
  over: boolean;
  usedMb: number;
  capMb: number;
}

export interface MemoryGuardOptions {
  capMb: number;
  /** The worker's own memory in bytes, measured on each check. */
  measure: () => number;
  /** Each held session's id with when it last served a request. */
  sessions: () => Iterable<readonly [string, number]>;
  /** Sessions no check may evict: the one serving the current request. */
  keep: () => ReadonlySet<string>;
  evict: (sessionId: string) => void;
}

/**
 * Past the ceiling, a check evicts the least recently used sessions: the share of them that the excess is of what
 * the worker holds, at least one. Dropped data is freed only when the collector runs, so each check measures
 * again rather than evicting until the reading falls.
 */
export function createMemoryGuard(options: MemoryGuardOptions) {
  const capBytes = options.capMb * MB;
  let used = 0;
  return {
    /** Measures, and evicts when past the ceiling; returns the sessions evicted, least recently used first. */
    check(): string[] {
      used = options.measure();
      if (used <= capBytes) return [];
      const keep = options.keep();
      const candidates = [...options.sessions()]
        .filter(([sid]) => !keep.has(sid))
        .sort((a, b) => a[1] - b[1]);
      const share = Math.max(1, Math.ceil((candidates.length * (used - capBytes)) / used));
      const evicted = candidates.slice(0, share).map(([sid]) => sid);
      for (const sid of evicted) options.evict(sid);
      return evicted;
    },
    pressure(): MemoryPressure {
      return {
        over: used > capBytes,
        usedMb: Math.round(used / MB),
        capMb: options.capMb,
      };
    },
  };
}

/** What a demo session writes past its row cap gets: a typed refusal the client names, never a 500. */
export const ROW_CAP_MESSAGE = "demo-row-cap";

export function rowCapError(): ORPCError<"DEMO_ROW_CAP", undefined> {
  return new ORPCError("DEMO_ROW_CAP", {
    status: 507,
    message: ROW_CAP_MESSAGE,
  });
}

/** Rows across the given tables of the transaction's schema (its search_path), in one statement. */
export async function countRows(tx: Tx, tables: readonly string[]): Promise<number> {
  if (tables.length === 0) return 0;
  const counts = sql.join(
    tables.map((t) => sql`(select count(*) from ${sql.identifier(t)})`),
    sql` + `,
  );
  const result = (await tx.execute(sql`select (${counts})::int as n`)) as unknown as {
    rows: { n: number }[];
  };
  return Number(result.rows[0]?.n ?? 0);
}

/**
 * The database with every outer transaction checked before it commits: when the session's schema would hold more
 * than `baseline + maxRows` rows, the write is refused and rolled back. Reads and writes outside a transaction pass.
 */
export function capRows(
  db: Db,
  options: {
    maxRows: number;
    baseline: number;
    count: (tx: Tx) => Promise<number>;
  },
): Db {
  const transaction: Db["transaction"] = (fn, config) =>
    db.transaction(async (tx) => {
      const result = await fn(tx);
      if ((await options.count(tx)) > options.baseline + options.maxRows) throw rowCapError();
      return result;
    }, config);
  return new Proxy(db, {
    get: (target, key, receiver) =>
      key === "transaction" ? transaction : Reflect.get(target, key, receiver),
  });
}

/**
 * Uploads kept in the worker's memory per demo session, each session within `capBytes`. Reads and writes go to the
 * session `current()` names, the one holding the request queue; Reset and eviction drop a session's files.
 */
export function sessionFileStore(capBytes: number, current: () => string | null) {
  const held = new Map<string, { files: Map<string, Uint8Array>; bytes: number }>();
  const store: FileStore = {
    async put(key, bytes) {
      const sid = current();
      if (sid === null) throw new Error("no-demo-session");
      const own = held.get(sid) ?? {
        files: new Map<string, Uint8Array>(),
        bytes: 0,
      };
      if (own.bytes + bytes.length > capBytes) throw new Error("store-full");
      own.files.set(key, bytes);
      own.bytes += bytes.length;
      held.set(sid, own);
    },
    get: async (key) => {
      const sid = current();
      return (sid === null ? undefined : held.get(sid)?.files.get(key)) ?? null;
    },
  };
  return {
    store,
    /** Bytes the session holds. */
    used: (sid: string) => held.get(sid)?.bytes ?? 0,
    drop: (sid: string) => void held.delete(sid),
  };
}
