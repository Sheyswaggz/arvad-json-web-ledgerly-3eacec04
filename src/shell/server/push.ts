import { EventEmitter } from "node:events";
import type pg from "pg";

/** What a subscriber receives: an id to resume after, and the topic that changed (a module's query family). */
export interface PushEvent {
  id: string;
  topic: string;
}

/** The scope of a channel: a workspace, and in demo mode the visitor's demo session. */
export interface PushScope {
  workspaceId: string;
  demoSessionId: string | null;
}

export interface PushHub {
  publish(scope: PushScope, topic: string): Promise<void>;
  /** Events after `lastEventId` first, then live ones, until `signal` aborts or the scope is reset. */
  subscribe(
    scope: PushScope,
    lastEventId: string | undefined,
    signal: AbortSignal | undefined,
  ): AsyncIterable<PushEvent>;
}

async function* follow(
  bus: EventEmitter,
  key: string,
  read: () => Promise<PushEvent[]> | PushEvent[],
  signal: AbortSignal | undefined,
  isEnded: () => boolean = () => false,
): AsyncGenerator<PushEvent> {
  let wake: (() => void) | null = null;
  const onEvent = () => wake?.();
  bus.on(key, onEvent);
  signal?.addEventListener("abort", onEvent, { once: true });
  try {
    while (!signal?.aborted && !isEnded()) {
      const ready = new Promise<void>((resolve) => (wake = resolve));
      // A read returns one page; read until one comes back empty, so a long backlog never waits on the next event.
      for (let page = await read(); page.length; page = await read()) {
        for (const e of page) yield e;
        if (signal?.aborted || isEnded()) return;
      }
      if (isEnded()) return;
      await ready;
    }
  } finally {
    bus.off(key, onEvent);
  }
}

const PAGE = 500;
const RELISTEN_MS = 1000;

/**
 * Production: rows in `shell_push_event`, and a NOTIFY naming the channel wakes the subscribers of every
 * instance on the database, which read the rows after their cursor. Publishers of one channel take a
 * transaction lock, so ids commit in order and a reader that has seen an id has seen every lower one.
 * A lost listening connection is replaced, and every subscriber re-reads, so no event waits for the next.
 */
export async function createPostgresPush(pool: pg.Pool): Promise<PushHub & { close(): void }> {
  const bus = new EventEmitter().setMaxListeners(0);
  let stopped = false;
  let drop: (() => void) | null = null;
  const wakeAll = () => {
    for (const key of bus.eventNames()) bus.emit(key);
  };
  const listen = async (): Promise<void> => {
    const listener = await pool.connect();
    let lost = false;
    const relisten = (e?: unknown) => {
      if (lost) return;
      lost = true;
      drop = null;
      listener.release(true);
      if (stopped) return;
      if (e) console.error("push listener lost:", e);
      const retry = (): void => {
        if (stopped) return;
        void listen()
          .then(wakeAll)
          .catch((err: unknown) => {
            console.error("push listener:", err);
            setTimeout(retry, RELISTEN_MS).unref();
          });
      };
      setTimeout(retry, RELISTEN_MS).unref();
    };
    listener.on("notification", (n) => n.payload && bus.emit(n.payload));
    listener.on("error", relisten);
    listener.on("end", () => relisten());
    try {
      await listener.query("listen shell_push");
    } catch (e) {
      lost = true;
      listener.release(true);
      throw e;
    }
    drop = () => relisten();
  };
  await listen();
  const channelOf = (s: PushScope) => `w:${s.workspaceId}`;
  return {
    async publish(scope, topic) {
      const channel = channelOf(scope);
      const client = await pool.connect();
      try {
        await client.query("begin");
        await client.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [channel]);
        await client.query(
          "insert into shell_push_event (channel, topic, created_at) values ($1, $2, now())",
          [channel, topic],
        );
        // Delivered at commit, after the row is visible.
        await client.query("select pg_notify('shell_push', $1)", [channel]);
        await client.query("commit");
        client.release();
      } catch (e) {
        await client.query("rollback").catch(() => undefined);
        client.release(true);
        throw e;
      }
    },
    subscribe(scope, lastEventId, signal) {
      const channel = channelOf(scope);
      let cursor = /^\d+$/.test(lastEventId ?? "") ? lastEventId! : null;
      let checked = false;
      const latest = async () =>
        (
          await pool.query(
            "select coalesce(max(id), 0)::text as id from shell_push_event where channel = $1",
            [channel],
          )
        ).rows[0].id as string;
      return follow(
        bus,
        channel,
        async () => {
          if (cursor === null) {
            cursor = await latest();
            checked = true;
            return [];
          }
          // A resume id past the newest row (a restored or rebuilt database) starts from the newest row.
          if (!checked) {
            checked = true;
            const newest = await latest();
            if (BigInt(cursor) > BigInt(newest)) cursor = newest;
            // Rows older than PUSH_RESUME_WINDOW_MS (retention.ts) are pruned daily; a resume id whose row is gone may
            // have missed events, so the subscriber gets one "*" event and refreshes everything.
            else if (cursor !== "0") {
              const kept = await pool.query(
                "select 1 from shell_push_event where channel = $1 and id = $2",
                [channel, cursor],
              );
              if (!kept.rows.length) {
                cursor = newest;
                return [{ id: newest, topic: "*" }] as PushEvent[];
              }
            }
          }
          const { rows } = await pool.query(
            `select id::text, topic from shell_push_event where channel = $1 and id > $2 order by id limit ${PAGE}`,
            [channel, cursor],
          );
          if (rows.length) cursor = rows.at(-1).id;
          return rows as PushEvent[];
        },
        signal,
      );
    },
    /** Stops listening and gives the connection back, so the pool can end. */
    close() {
      stopped = true;
      drop?.();
      wakeAll();
    },
  };
}

/**
 * Demo: an in-memory log per demo session, never read from the database, so a long-lived stream
 * never runs a query outside the worker's request queue. Ids are `<generation>-<n>`; a Reset starts
 * a new generation, ends open streams, and a resume from an older generation replays the new one.
 */
export function createDemoPush(maxEvents = 500) {
  const bus = new EventEmitter().setMaxListeners(0);
  const sessions = new Map<
    string,
    { generation: number; next: number; events: (PushEvent & { n: number; channel: string })[] }
  >();
  const stateOf = (sid: string) => {
    let s = sessions.get(sid);
    if (!s) sessions.set(sid, (s = { generation: 1, next: 1, events: [] }));
    return s;
  };
  const keyOf = (scope: PushScope) => `${scope.demoSessionId}:${scope.workspaceId}`;
  const hub: PushHub = {
    async publish(scope, topic) {
      const s = stateOf(scope.demoSessionId!);
      const n = s.next++;
      s.events.push({ id: `${s.generation}-${n}`, n, topic, channel: scope.workspaceId });
      if (s.events.length > maxEvents) s.events.shift();
      bus.emit(keyOf(scope));
    },
    subscribe(scope, lastEventId, signal) {
      const s = stateOf(scope.demoSessionId!);
      const generation = s.generation;
      const m = /^(\d+)-(\d+)$/.exec(lastEventId ?? "");
      let after = m === null ? s.next - 1 : Number(m[1]) === generation ? Number(m[2]) : 0;
      const read = () => {
        const out = s.events.filter((e) => e.channel === scope.workspaceId && e.n > after);
        if (out.length) after = out.at(-1)!.n;
        return out.map(({ id, topic }) => ({ id, topic }));
      };
      return follow(
        bus,
        keyOf(scope),
        read,
        signal,
        () => stateOf(scope.demoSessionId!).generation !== generation,
      );
    },
  };
  return {
    hub,
    reset(sid: string) {
      const s = stateOf(sid);
      sessions.set(sid, { generation: s.generation + 1, next: 1, events: [] });
      for (const key of bus.eventNames()) if (String(key).startsWith(`${sid}:`)) bus.emit(key);
    },
    drop(sid: string) {
      sessions.delete(sid);
    },
  };
}
