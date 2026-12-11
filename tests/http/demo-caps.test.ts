// The demo's caps, each proved with a case past its limit: new sessions per address per hour, the session cap with
// its retry estimate, memory-pressure eviction that spares the session serving a request, rows per session, uploads
// per session, and the environment that sets them.
import { ORPCError } from "@orpc/server";
import { describe, expect, it, vi } from "vitest";
import * as schema from "../../src/server/db/schema";
import {
  admission,
  capRows,
  countRows,
  createMemoryGuard,
  createSignupLimiter,
  ROW_CAP_MESSAGE,
  sessionFileStore,
} from "../../src/shell/server/demo/caps";
import { readEnv } from "../../src/shell/server/env";
import { createHarness, LOADED_TEST_TIMEOUT_MS, person } from "../api/harness";

vi.setConfig({ testTimeout: LOADED_TEST_TIMEOUT_MS });

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const MB = 1024 * 1024;

describe("new demo sessions per address per hour", () => {
  it("refuses the start past the limit until the oldest start of the hour lapses, per address", () => {
    let now = 0;
    const limiter = createSignupLimiter(2, () => now);
    expect(limiter.waitMs("203.0.113.7")).toBe(0);
    limiter.record("203.0.113.7");
    now = 10 * MINUTE;
    limiter.record("203.0.113.7");
    now = 20 * MINUTE;
    expect(limiter.waitMs("203.0.113.7")).toBe(40 * MINUTE);
    expect(limiter.waitMs("198.51.100.2")).toBe(0);
    now = HOUR + 1;
    expect(limiter.waitMs("203.0.113.7")).toBe(0);
    limiter.record("203.0.113.7");
    expect(limiter.waitMs("203.0.113.7")).toBe(10 * MINUTE - 1);
  });
});

describe("admission", () => {
  const base = {
    maxSessions: 2,
    idleEvictMs: 30 * MINUTE,
    pressure: false,
    signupWaitMs: 0,
    now: HOUR,
  };

  it("opens below every cap", () => {
    expect(admission({ ...base, lastSeen: [HOUR] })).toEqual({ open: true });
  });

  it("at the session cap, answers when the least recently seen session goes idle, one sweep later", () => {
    expect(admission({ ...base, lastSeen: [HOUR - 10 * MINUTE, HOUR - 2 * MINUTE] })).toEqual({
      open: false,
      reason: "sessions",
      retryAfterSeconds: (21 * MINUTE) / 1000,
    });
  });

  it("past the memory ceiling refuses below the session cap, at least a minute away", () => {
    expect(admission({ ...base, pressure: true, lastSeen: [] })).toEqual({
      open: false,
      reason: "sessions",
      retryAfterSeconds: 60,
    });
  });

  it("over the hourly share names it, and when both apply answers the longer wait", () => {
    expect(admission({ ...base, lastSeen: [], signupWaitMs: 5 * MINUTE })).toEqual({
      open: false,
      reason: "signups",
      retryAfterSeconds: 300,
    });
    const both = { ...base, lastSeen: [HOUR, HOUR] };
    expect(admission({ ...both, signupWaitMs: 50 * MINUTE })).toMatchObject({
      reason: "signups",
    });
    expect(admission({ ...both, signupWaitMs: MINUTE })).toMatchObject({
      reason: "sessions",
    });
  });
});

describe("memory pressure", () => {
  const guard = (usedMb: number, keep: string[] = []) => {
    const held = new Map([
      ["a", 300],
      ["b", 100],
      ["c", 200],
      ["d", 400],
    ]);
    const evicted: string[] = [];
    const memory = createMemoryGuard({
      capMb: 100,
      measure: () => usedMb * MB,
      sessions: () => held,
      keep: () => new Set(keep),
      evict: (sid) => {
        evicted.push(sid);
        held.delete(sid);
      },
    });
    return { memory, evicted };
  };

  it("under the ceiling evicts nothing and reports no pressure", () => {
    const { memory, evicted } = guard(100);
    expect(memory.check()).toEqual([]);
    expect(evicted).toEqual([]);
    expect(memory.pressure()).toEqual({ over: false, usedMb: 100, capMb: 100 });
  });

  it("past the ceiling evicts the least recently used, never the session serving a request", () => {
    const { memory, evicted } = guard(110, ["b"]);
    expect(memory.check()).toEqual(["c"]);
    expect(evicted).toEqual(["c"]);
    expect(memory.pressure()).toEqual({ over: true, usedMb: 110, capMb: 100 });
  });

  it("evicts the share of sessions the excess is of the whole, keeping the served one even when all must go", () => {
    expect(guard(200).memory.check()).toEqual(["b", "c"]);
    expect(guard(10_000, ["a"]).memory.check()).toEqual(["b", "c", "d"]);
  });
});

describe("rows per session", () => {
  it("refuses the write that would pass the cap with a typed error, and rolls it back", async () => {
    const h = await createHarness();
    const tables = (
      await h.pg.query<{ t: string }>(
        "select tablename as t from pg_tables where schemaname = 'public' order by 1",
      )
    ).rows.map((r) => r.t);
    const baseline = await h.db.transaction((tx) => countRows(tx, tables));
    const db = capRows(h.db, {
      maxRows: 2,
      baseline,
      count: (tx) => countRows(tx, tables),
    });
    const { rt } = await h.as(person("p1"), null, { ...h.services, db });
    const at = new Date(0);
    const workspace = (id: string) => ({
      id,
      name: id,
      slug: id,
      createdAt: at,
      updatedAt: at,
    });

    await rt.write((tx) =>
      tx.insert(schema.shellWorkspace).values([workspace("w1"), workspace("w2")]),
    );
    const refused = await rt
      .write((tx) => tx.insert(schema.shellWorkspace).values(workspace("w3")))
      .catch((e: unknown) => e);
    expect(refused).toBeInstanceOf(ORPCError);
    expect((refused as ORPCError<string, unknown>).message).toBe(ROW_CAP_MESSAGE);
    expect((refused as ORPCError<string, unknown>).status).toBe(507);
    expect((await h.db.select().from(schema.shellWorkspace)).map((w) => w.id).sort()).toEqual([
      "w1",
      "w2",
    ]);

    // A delete frees room, and reads are never refused.
    await rt.write((tx) => tx.delete(schema.shellWorkspace));
    await rt.write((tx) => tx.insert(schema.shellWorkspace).values(workspace("w3")));
    expect((await db.select().from(schema.shellWorkspace)).map((w) => w.id)).toEqual(["w3"]);
    await h.close();
  }, 30_000);
});

describe("uploads per session", () => {
  it("refuses a file past the session's cap, keeps sessions apart, and frees a session's bytes when dropped", async () => {
    let current: string | null = "s1";
    const uploads = sessionFileStore(10, () => current);
    await uploads.store.put("w/a", new Uint8Array(6));
    await expect(uploads.store.put("w/b", new Uint8Array(6))).rejects.toThrow("store-full");
    expect(uploads.used("s1")).toBe(6);

    current = "s2";
    await uploads.store.put("w/b", new Uint8Array(6));
    expect(await uploads.store.get("w/a")).toBeNull();

    current = "s1";
    expect(await uploads.store.get("w/a")).toHaveLength(6);
    uploads.drop("s1");
    expect(await uploads.store.get("w/a")).toBeNull();
    await uploads.store.put("w/c", new Uint8Array(10));

    current = null;
    await expect(uploads.store.put("w/d", new Uint8Array(1))).rejects.toThrow("no-demo-session");
  });
});

describe("the caps' environment", () => {
  it("reads each cap with its default, and an empty value as unset", () => {
    const blank = {
      DEMO_MAX_SESSIONS: "",
      DEMO_MAX_RSS_MB: "",
      DEMO_SIGNUPS_PER_IP_HOUR: "",
      DEMO_MAX_ROWS: "",
      DEMO_MAX_UPLOAD_BYTES: "",
      DEMO_IDLE_EVICT_MINUTES: "",
    };
    expect(readEnv({ APP_MODES: "demo", ...blank }).demo).toMatchObject({
      maxSessions: 50,
      maxRssMb: 1536,
      signupsPerIpHour: 20,
      maxRows: 5000,
      maxUploadBytes: 25 * MB,
      idleEvictMinutes: 30,
    });
    expect(
      readEnv({
        APP_MODES: "demo",
        DEMO_SIGNUPS_PER_IP_HOUR: "3",
        DEMO_MAX_ROWS: "100",
        DEMO_MAX_UPLOAD_BYTES: "0",
        DEMO_MAX_RSS_MB: "256",
      }).demo,
    ).toMatchObject({
      signupsPerIpHour: 3,
      maxRows: 100,
      maxUploadBytes: 0,
      maxRssMb: 256,
    });
  });

  it("stops the server at start on a cap that is not a whole number in range", () => {
    for (const [name, value] of [
      ["DEMO_SIGNUPS_PER_IP_HOUR", "0"],
      ["DEMO_MAX_ROWS", "-1"],
      ["DEMO_MAX_ROWS", "1e3"],
      ["DEMO_MAX_UPLOAD_BYTES", "2.5"],
      ["DEMO_MAX_RSS_MB", "32"],
      ["DEMO_MAX_SESSIONS", "many"],
      ["DEMO_IDLE_EVICT_MINUTES", "0"],
    ] as const)
      expect(() => readEnv({ APP_MODES: "demo", [name]: value }), `${name}=${value}`).toThrow(name);
  });
});
