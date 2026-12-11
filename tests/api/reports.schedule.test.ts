// Generated: the fast tier's API checks for reports's schedule; regenerate instead of editing.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appRouter } from "../../src/generated/router";
import { createHarness, person } from "./harness";

const valid = {
  report: "reports-report-ws-a",
  frequency: "monthly",
  weekday: 1,
  monthDay: 1,
  hour: 7,
  recipients: ["person-0001"],
  status: "active",
  lastSentAt: "2026-10-01T07:00:00.000Z",
};
const theirs = {
  report: "reports-report-ws-b",
  frequency: "monthly",
  weekday: 1,
  monthDay: 1,
  hour: 7,
  recipients: ["person-0001"],
  status: "active",
  lastSentAt: "2026-10-01T07:00:00.000Z",
};

describe("reports.schedule", () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const owner = person("u-owner");
  const other = person("u-other");
  beforeAll(async () => {
    h = await createHarness();
    await h.member(owner, "ws-a", "owner");
    await h.member(other, "ws-b", "owner");
    await h.row("reports_report", {
      id: "reports-report-ws-a",
      workspace_id: "ws-a",
      name: "Receivables aging",
      description: "What clients still owe, by how late it is.",
      source: "invoices.invoices",
      measure: "balance",
      group_by: "aging",
      bucket: "month",
      split_by: null,
      filters: '["status:sent","status:partial","status:overdue"]',
      range: "all",
      range_on: null,
      chart: "bar",
      sort: "natural",
      pinned: true,
      author: null,
      result: null,
      created_at: "2026-10-15T09:00:00.000Z",
      updated_at: "2026-10-15T09:00:00.000Z",
    });
    await h.row("reports_report", {
      id: "reports-report-ws-b",
      workspace_id: "ws-b",
      name: "Receivables aging",
      description: "What clients still owe, by how late it is.",
      source: "invoices.invoices",
      measure: "balance",
      group_by: "aging",
      bucket: "month",
      split_by: null,
      filters: '["status:sent","status:partial","status:overdue"]',
      range: "all",
      range_on: null,
      chart: "bar",
      sort: "natural",
      pinned: true,
      author: null,
      result: null,
      created_at: "2026-10-15T09:00:00.000Z",
      updated_at: "2026-10-15T09:00:00.000Z",
    });
  });
  afterAll(() => h.close());

  it.each([["owner", true]])("a %s creates only with reports.schedule: %s", async (role, ok) => {
    const who = person(`u-${role}`);
    if (role !== "owner") await h.member(who, "ws-a", role);
    const attempt = call(appRouter.reports.schedules.create, valid as never, {
      context: await h.as(role === "owner" ? owner : who, "ws-a"),
    });
    if (ok) await expect(attempt).resolves.toMatchObject({ id: expect.any(String) });
    else await expect(attempt).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuses a signed-out caller on every procedure", async () => {
    await expect(
      call(appRouter.reports.schedules.list, {} as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.reports.schedules.create, valid as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.reports.schedules.update, { id: "x" } as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      call(appRouter.reports.schedules.remove, { id: "x" } as never, { context: await h.as(null) }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("refuses a body its schema does not accept", async () => {
    await expect(
      call(
        appRouter.reports.schedules.create,
        {
          report: "reports-report-ws-a",
          frequency: "not-a-value",
          weekday: 1,
          monthDay: 1,
          hour: 7,
          recipients: ["person-0001"],
          status: "active",
          lastSentAt: "2026-10-01T07:00:00.000Z",
        } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("refuses a write naming another workspace's record or person, or a missing record, and writes nothing", async () => {
    const count = async () =>
      (await h.pg.query<{ n: number }>('select count(*)::int as n from "reports_schedule"'))
        .rows[0]!.n;
    const before = await count();
    await expect(
      call(
        appRouter.reports.schedules.create,
        { ...valid, report: "reports-report-ws-b" } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    await expect(
      call(appRouter.reports.schedules.create, { ...valid, report: "missing-record" } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    expect(await count()).toBe(before);
    const mine = (await call(appRouter.reports.schedules.create, valid as never, {
      context: await h.as(owner, "ws-a"),
    })) as unknown as Record<string, unknown>;
    await expect(
      call(
        appRouter.reports.schedules.update,
        { id: mine.id, report: "reports-report-ws-b" } as never,
        { context: await h.as(owner, "ws-a") },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    await expect(
      call(appRouter.reports.schedules.update, { id: mine.id, report: "missing-record" } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "CONFLICT", message: "foreign-key" });
    const [stored] = (
      await h.pg.query<Record<string, unknown>>('select * from "reports_schedule" where id = $1', [
        mine.id,
      ])
    ).rows;
    expect(stored?.["report_id"]).toBe(mine["report"]);
  });

  it("keeps another workspace's rows out of reach", async () => {
    const made = (await call(appRouter.reports.schedules.create, theirs as never, {
      context: await h.as(other, "ws-b"),
    })) as { id: string };
    const mine = (await call(appRouter.reports.schedules.list, {} as never, {
      context: await h.as(owner, "ws-a"),
    })) as { rows: { id: string }[] };
    expect(mine.rows.map((r) => r.id)).not.toContain(made.id);
    await expect(
      call(appRouter.reports.schedules.remove, { id: made.id } as never, {
        context: await h.as(owner, "ws-a"),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("reports.schedules.pause sets status from active to paused, as stored and as read back", async () => {
    const stored = async () =>
      (
        await h.pg.query<Record<string, unknown>>(
          'select * from "reports_schedule" where id = $1',
          ["reports-schedule-ws-a"],
        )
      ).rows[0]?.["status"];
    await h.row("reports_schedule", {
      id: "reports-schedule-ws-a",
      workspace_id: "ws-a",
      report_id: "reports-report-ws-a",
      frequency: "monthly",
      weekday: 1,
      month_day: 1,
      hour: 7,
      recipients: '["person-0001"]',
      status: "active",
      last_sent_at: "2026-10-01T07:00:00.000Z",
      created_at: "2026-10-15T09:00:00.000Z",
      updated_at: "2026-10-15T09:00:00.000Z",
    });
    await h.pg.query('update "reports_schedule" set "status" = $1 where id = $2', [
      "active",
      "reports-schedule-ws-a",
    ]);
    expect(await stored()).toBe("active");
    const answer = (await call(
      appRouter.reports.schedules.pause,
      { id: "reports-schedule-ws-a" } as never,
      { context: await h.as(owner, "ws-a") },
    )) as unknown as Record<string, unknown>;
    expect(await stored()).toBe("paused");
    expect(answer["status"]).toBe("paused");
  });

  it("reports.schedules.resume sets status from paused to active, as stored and as read back", async () => {
    const stored = async () =>
      (
        await h.pg.query<Record<string, unknown>>(
          'select * from "reports_schedule" where id = $1',
          ["reports-schedule-ws-a"],
        )
      ).rows[0]?.["status"];
    await h.pg.query('update "reports_schedule" set "status" = $1 where id = $2', [
      "paused",
      "reports-schedule-ws-a",
    ]);
    expect(await stored()).toBe("paused");
    const answer = (await call(
      appRouter.reports.schedules.resume,
      { id: "reports-schedule-ws-a" } as never,
      { context: await h.as(owner, "ws-a") },
    )) as unknown as Record<string, unknown>;
    expect(await stored()).toBe("active");
    expect(answer["status"]).toBe("active");
  });
});
