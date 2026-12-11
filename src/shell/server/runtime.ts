import { ORPCError } from "@orpc/server";
import { randomUUID } from "node:crypto";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "../../server/db/schema";
import type { Adapters, OutboxMessage } from "./adapters";
import type { AppMode } from "./env";
import type { FileStore } from "./files";
import type { PushHub, PushScope } from "./push";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export interface SignedInUser {
  id: string;
  name: string;
  email: string;
}

/** Who is asking, in which workspace, with what: resolved by the shell before any module code runs. */
export interface Access {
  workspaceId: string;
  /** A fixed role, or a custom role's id with customRoles on. */
  role: string;
  permissions: ReadonlySet<string>;
  entitlements: ReadonlySet<string> | "all";
  /** The plan's maximum per meter; a meter not listed is unlimited. */
  limits: ReadonlyMap<string, number>;
}

/** Everything module code may use; built by the shell per request and per job. Module code never reads the mode. */
export interface RuntimeContext {
  readonly mode: AppMode;
  readonly workspaceId: string;
  readonly user: SignedInUser | null;
  readonly role: string | null;
  /** The client address, for rate classes. */
  readonly client: string;
  can(permission: string): boolean;
  entitled(entitlement: string): boolean;
  /** The plan's maximum for a meter, or null when the meter is unlimited. */
  limit(meter: string): number | null;
  now(): Date;
  newId(prefix: string): string;
  /** Reads only; every write goes through `write`. */
  db: Db;
  /** A transaction; push events and adapter sends inside it go out after it commits and are dropped if it fails. */
  write<T>(fn: (tx: Tx) => Promise<T>): Promise<T>;
  push: { publish(topic: string): void };
  /** Adapter sends, queued until the surrounding write commits. */
  send(message: OutboxMessage): void;
  /** A job for after the write: enqueued once the surrounding write commits, dropped if it fails; it runs in this workspace. */
  enqueue(queue: string, data: object): void;
  /**
   * The mode's file storage, for `storeFile`: `put` keeps bytes under a new key in this workspace and returns the
   * key. Bytes no shell_file row names are never served.
   */
  files: { put(bytes: Uint8Array): Promise<string> };
  /**
   * A signed-out visitor's context in another workspace, for a public write: no user, no role, no permission; its
   * writes, pushes and jobs land in that workspace (and, in the demo, in this visitor's session).
   */
  forWorkspace(workspaceId: string): RuntimeContext;
}

export interface ModeServices {
  mode: AppMode;
  db: Db;
  now(): Date;
  newId(prefix: string): string;
  push: PushHub;
  adapters: Adapters;
  /** Puts a job on its queue; set once the mode's job runner has started. */
  enqueue?: (queue: string, data: object) => Promise<unknown>;
  /** Where the mode keeps files (uploads and the files server code stores); set when the mode's API is made. */
  files?: FileStore;
}

export function createRuntimeContext(
  services: ModeServices,
  scope: PushScope,
  user: SignedInUser | null,
  access: Access | null,
  client = "unknown",
): RuntimeContext {
  let pending: {
    topics: string[];
    messages: OutboxMessage[];
    jobs: { queue: string; data: object }[];
  } | null = null;
  const publish = (topic: string) =>
    services.push.publish(scope, topic).catch((e: unknown) => console.error("push failed", e));
  // The job runs where the write happened: this workspace, and in the demo this visitor's session.
  const enqueue = (queue: string, data: object) =>
    (
      services.enqueue?.(queue, {
        ...data,
        workspaceId: scope.workspaceId,
        demoSessionId: scope.demoSessionId,
      }) ?? Promise.resolve()
    ).catch((e: unknown) => console.error("enqueue failed", e));
  const deliver = (m: OutboxMessage) =>
    services.adapters
      .send(m, { workspaceId: scope.workspaceId, now: services.now() })
      .catch((e: unknown) => console.error("adapter send failed", e));
  return {
    mode: services.mode,
    workspaceId: scope.workspaceId,
    user,
    role: access?.role ?? null,
    client,
    can: (p) => access?.permissions.has(p) ?? false,
    entitled: (e) => access?.entitlements === "all" || (access?.entitlements.has(e) ?? false),
    limit: (meter) => access?.limits.get(meter) ?? null,
    now: services.now,
    newId: services.newId,
    db: services.db,
    async write(fn) {
      const outer = pending === null;
      if (outer) pending = { topics: [], messages: [], jobs: [] };
      const queued = pending!;
      try {
        const result = await services.db.transaction(fn).catch(toApiError);
        if (outer) {
          for (const topic of new Set(queued.topics)) void publish(topic);
          for (const m of queued.messages) void deliver(m);
          for (const j of queued.jobs) void enqueue(j.queue, j.data);
        }
        return result;
      } finally {
        if (outer) pending = null;
      }
    },
    push: {
      publish(topic) {
        if (pending) pending.topics.push(topic);
        else void publish(topic);
      },
    },
    send(message) {
      if (pending) pending.messages.push(message);
      else void deliver(message);
    },
    enqueue(queue, data) {
      if (pending) pending.jobs.push({ queue, data });
      else void enqueue(queue, data);
    },
    files: {
      async put(bytes) {
        if (!services.files || !scope.workspaceId)
          throw new Error("no file storage for this context");
        // The key is made here, never by module code, so it cannot name a path or another workspace.
        const key = `${scope.workspaceId}/${randomUUID()}`;
        await services.files.put(key, bytes);
        return key;
      },
    },
    forWorkspace: (workspaceId) =>
      createRuntimeContext(services, { ...scope, workspaceId }, null, null, client),
  };
}

/**
 * Constraint errors are typed conflicts, not 500s: a missing or still-referenced row (23503, and
 * 23001 for `on delete restrict`), a duplicate key (23505) and a failed check (23514).
 */
function toApiError(error: unknown): never {
  const code =
    (error as { code?: string; cause?: { code?: string } }).cause?.code ??
    (error as { code?: string }).code;
  if (code === "23503" || code === "23001")
    throw new ORPCError("CONFLICT", { message: "foreign-key" });
  if (code === "23505") throw new ORPCError("CONFLICT", { message: "duplicate" });
  if (code === "23514") throw new ORPCError("BAD_REQUEST", { message: "check" });
  throw error;
}
