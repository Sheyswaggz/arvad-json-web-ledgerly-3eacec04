// The demo clock per session: scheduled jobs and scripted steps fall due on each session's own clock, run in
// order and once each when it moves, reading their own instant; a move is bounded; sessions never share a clock.
import { describe, expect, it } from "vitest";
import * as schema from "../../src/server/db/schema";
import { JOB_HANDLERS } from "../../src/generated/jobs";
import { cronTimes, runJobIn, type CronFields } from "../../src/shell/server/jobs";
import {
  createSessionClock,
  DEMO_BOOT_INSTANT,
  MAX_ADVANCE_DAYS,
  moveMs,
  type DueItem,
} from "../../src/shell/server/demo/clock";
import { createHarness } from "../api/harness";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const daily = (hour: number, minute = 0): CronFields => ({
  minute: [minute],
  hour: [hour],
  dayOfMonth: null,
  month: null,
  dayOfWeek: null,
});
const at = (iso: string) => Date.parse(iso);

/** A session's clock over daily crons whose runs record the instant the clock read while each ran. */
function recordingClock(
  crons: Record<string, CronFields>,
  realtime = false,
  wallNow?: () => number,
) {
  const runs: { id: string; at: number; read: number }[] = [];
  const clock = createSessionClock({
    realtime,
    wallNow,
    due: (after, until): DueItem[] =>
      Object.entries(crons).flatMap(([id, cron]) =>
        cronTimes(cron, after, until).map((t) => ({
          at: t,
          id,
          run: async () => void runs.push({ id, at: t, read: clock.now() }),
        })),
      ),
  });
  return { clock, runs };
}

describe("cron instants", () => {
  it("names each instant after the start and up to the end, in order, in UTC", () => {
    const from = at("2026-10-15T09:00:00Z");
    expect(cronTimes(daily(7), from, from + 2 * DAY).map((t) => new Date(t).toISOString())).toEqual(
      ["2026-10-16T07:00:00.000Z", "2026-10-17T07:00:00.000Z"],
    );
    expect(cronTimes(daily(9), from, from + DAY)).toEqual([from + DAY]);
    expect(cronTimes(daily(9), from - 1, from)).toEqual([from]);
  });

  it("matches a day by either day field when both are restricted", () => {
    // 2026-11-01 is a Sunday.
    const cron: CronFields = {
      minute: [0],
      hour: [0],
      dayOfMonth: [3],
      month: null,
      dayOfWeek: [0],
    };
    const days = cronTimes(cron, at("2026-10-31T00:00:00Z"), at("2026-11-08T00:00:00Z"));
    expect(days.map((t) => new Date(t).toISOString().slice(0, 10))).toEqual([
      "2026-11-01",
      "2026-11-03",
      "2026-11-08",
    ]);
  });
});

describe("clock moves", () => {
  it("lands the next morning, a day on, or an exact span within the bound, and refuses anything else", () => {
    const nine = at("2026-10-15T09:00:00Z");
    expect(moveMs(nine, { step: "next-morning" })).toBe(DAY);
    expect(moveMs(nine - HOUR, { step: "next-morning" })).toBe(HOUR);
    expect(moveMs(nine + HOUR, { step: "next-day" })).toBe(DAY);
    expect(moveMs(nine, { seconds: 90 })).toBe(90_000);
    expect(moveMs(nine, { seconds: MAX_ADVANCE_DAYS * 86_400 })).toBe(MAX_ADVANCE_DAYS * DAY);
    for (const bad of [
      { seconds: MAX_ADVANCE_DAYS * 86_400 + 1 },
      { seconds: 0 },
      { seconds: -60 },
      { seconds: "60" },
      { step: "next-year" },
      {},
      null,
      "x",
    ])
      expect(moveMs(nine, bad)).toBeNull();
  });
});

describe("a session's clock", () => {
  it("runs every job due on the way, in order, once each, reading each job's own instant", async () => {
    const { clock, runs } = recordingClock({
      digest: daily(8),
      retention: daily(3, 15),
      inbox: daily(7),
    });
    expect(clock.now()).toBe(DEMO_BOOT_INSTANT);
    const ran = await clock.advance(DAY);
    const day1 = new Date(DEMO_BOOT_INSTANT + DAY).toISOString().slice(0, 10);
    expect(ran).toEqual([
      { id: "retention", at: `${day1}T03:15:00.000Z` },
      { id: "inbox", at: `${day1}T07:00:00.000Z` },
      { id: "digest", at: `${day1}T08:00:00.000Z` },
    ]);
    expect(runs.every((r) => r.read === r.at)).toBe(true);
    expect(clock.now()).toBe(DEMO_BOOT_INSTANT + DAY);
    // Nothing more is due at the same reading, and the next move runs only the next day's.
    expect(await clock.catchUp()).toEqual([]);
    await clock.advance(DAY);
    expect(runs.map((r) => r.id)).toEqual([
      "retention",
      "inbox",
      "digest",
      "retention",
      "inbox",
      "digest",
    ]);
    expect(new Set(runs.map((r) => `${r.id}@${r.at}`)).size).toBe(6);
  });

  it("runs moves and catch-ups one at a time, so overlapping calls never run a job twice", async () => {
    const { clock, runs } = recordingClock({
      hourly: { ...daily(0), hour: null },
    });
    await Promise.all([
      clock.advance(3 * HOUR),
      clock.catchUp(),
      clock.advance(2 * HOUR),
      clock.catchUp(),
    ]);
    expect(runs.map((r) => r.at)).toEqual(
      [0, 1, 2, 3, 4, 5].map((h) => DEMO_BOOT_INSTANT + h * HOUR),
    );
  });

  it("keeps each session on its own clock", async () => {
    const a = recordingClock({ digest: daily(8) });
    const b = recordingClock({ digest: daily(8) });
    await a.clock.advance(2 * DAY);
    expect(a.runs).toHaveLength(2);
    expect(b.runs).toHaveLength(0);
    expect(b.clock.now()).toBe(DEMO_BOOT_INSTANT);
    await b.clock.advance(DAY);
    expect(b.runs.map((r) => r.at)).toEqual([a.runs[0]!.at]);
    expect(a.clock.now()).toBe(DEMO_BOOT_INSTANT + 2 * DAY);
  });

  it("follows wall time in realtime and runs what wall time passes", async () => {
    let wall = 1_000_000;
    const { clock, runs } = recordingClock({ soon: daily(9, 1) }, true, () => wall);
    expect(await clock.catchUp()).toEqual([]);
    wall += 2 * MINUTE;
    expect(clock.now()).toBe(DEMO_BOOT_INSTANT + 2 * MINUTE);
    expect((await clock.catchUp()).map((r) => r.id)).toEqual(["soon"]);
    expect(await clock.catchUp()).toEqual([]);
    // A move adds to wall time's progress.
    await clock.advance(DAY);
    expect(clock.now()).toBe(DEMO_BOOT_INSTANT + 2 * MINUTE + DAY);
    expect(runs).toHaveLength(2);
  });

  it("starts over at the boot instant after a reset and stops a move in flight", async () => {
    let release: () => void = () => undefined;
    const held = new Promise<void>((r) => (release = r));
    const runs: string[] = [];
    const clock = createSessionClock({
      realtime: false,
      due: (after, until) =>
        cronTimes(daily(8), after, until).map((t) => ({
          at: t,
          id: "digest",
          run: async () => {
            runs.push(new Date(t).toISOString());
            if (runs.length === 1) await held;
          },
        })),
    });
    const moving = clock.advance(3 * DAY);
    await new Promise((r) => setTimeout(r, 10));
    clock.reset();
    release();
    expect(await moving).toEqual([]);
    expect(runs).toHaveLength(1);
    expect(clock.now()).toBe(DEMO_BOOT_INSTANT);
    await clock.advance(DAY);
    expect(runs).toEqual([runs[0], runs[0]]);
  });

  it("a scripted step at zero seconds runs as the session starts", async () => {
    const clock = createSessionClock({
      realtime: false,
      due: (after, until) =>
        DEMO_BOOT_INSTANT > after && DEMO_BOOT_INSTANT <= until
          ? [
              {
                at: DEMO_BOOT_INSTANT,
                id: "script.0",
                run: async () => undefined,
              },
            ]
          : [],
    });
    expect(await clock.catchUp()).toEqual([
      { id: "script.0", at: new Date(DEMO_BOOT_INSTANT).toISOString() },
    ]);
    expect(await clock.catchUp()).toEqual([]);
  });
});

const retention = JOB_HANDLERS.find((j) => j.id === "shell.audit.retention");

describe.skipIf(!retention)("the retention job on a session's clock", () => {
  it("removes audit rows older than the workspace's setting as the clock passes 03:15, and keeps the rest", async () => {
    const h = await createHarness();
    try {
      const ws = "ws-retention";
      await h.member({ id: "owner-1", name: "Owner", email: "owner-1@example.com" }, ws, "owner");
      await h.db.insert(schema.shellPreference).values({
        workspaceId: ws,
        userId: "",
        key: "shell.audit.retentionDays",
        value: "90",
        updatedAt: new Date(DEMO_BOOT_INSTANT),
      });
      const event = (id: string, daysOld: number) => ({
        id,
        workspaceId: ws,
        actorId: null,
        kind: "probe.item.created",
        entity: "probe.item",
        recordId: "r",
        summary: {},
        // Exactly the age at the session's boot; the job runs a day later.
        createdAt: new Date(DEMO_BOOT_INSTANT - daysOld * DAY),
      });
      // By name: the audit table exists only with the audit facet, and this file compiles in every app.
      for (const e of [event("old", 89.5), event("recent", 80)])
        await h.pg.query(
          "insert into shell_audit_event (id, workspace_id, actor_id, kind, entity, record_id, summary, created_at) values ($1, $2, $3, $4, $5, $6, $7, $8)",
          [
            e.id,
            e.workspaceId,
            e.actorId,
            e.kind,
            e.entity,
            e.recordId,
            JSON.stringify(e.summary),
            e.createdAt.toISOString(),
          ],
        );
      const clock = createSessionClock({
        realtime: false,
        due: (after, until) =>
          cronTimes(retention!.cron!, after, until).map((t) => ({
            at: t,
            id: retention!.id,
            run: () =>
              runJobIn({ ...h.services, now: () => new Date(clock.now()) }, retention!, {
                workspaceId: ws,
                demoSessionId: null,
                enter: (fn) => fn(),
              }),
          })),
      });
      const left = async () =>
        (await h.pg.query<{ id: string }>("select id from shell_audit_event")).rows
          .map((r) => r.id)
          .sort();
      expect(await clock.catchUp()).toEqual([]);
      expect(await left()).toEqual(["old", "recent"]);
      expect((await clock.advance(DAY)).map((r) => r.id)).toEqual(["shell.audit.retention"]);
      expect(await left()).toEqual(["recent"]);
    } finally {
      await h.close();
    }
    // Migrating a fresh database takes seconds when the whole suite runs at once.
  }, 30_000);
});
