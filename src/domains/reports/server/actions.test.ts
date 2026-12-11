// The report query and the reports APIs against the app's own migrated database. The test source reads the
// domain's own report table, so the checks hold in any app with the domain, whichever modules it has.
import { call } from "@orpc/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ROLES } from "../../../generated/config";
import { appRouter } from "../../../generated/router";
import type { MessageKey } from "../../../shell/api/client";
import { createHarness, person } from "./test-harness";
import type { ReportDraft } from "../shared/definition";
import { readOutcome } from "../shared/outcome";
import type { ReportSource } from "../shared/source";
import { outcomeOf } from "./actions";
import { deliverDue } from "./deliver";

const key = (k: string) => k as MessageKey;

/** A source over the domain's own reports, with one dimension of each kind. */
const SAVED: ReportSource = {
  id: "test.saved",
  label: key("reports.list.title"),
  description: key("reports.list.lead"),
  module: key("reports.nav"),
  table: "reportsReport",
  owner: "workspace",
  permission: "reports.read",
  measures: [
    { id: "count", label: key("reports.figures.total"), op: "count" },
    {
      id: "edit",
      label: key("reports.figures.total"),
      op: "span",
      from: "createdAt",
      to: "updatedAt",
      format: "hours",
    },
  ],
  dimensions: [
    {
      id: "chart",
      label: key("reports.column.chart"),
      kind: "enum",
      column: "chart",
      values: {
        bar: key("reports.report.chart.bar"),
        line: key("reports.report.chart.line"),
        table: key("reports.report.chart.table"),
      },
    },
    {
      id: "pinned",
      label: key("reports.field.pinned"),
      kind: "boolean",
      column: "pinned",
      yes: key("reports.list.pinned"),
      no: key("reports.value.none"),
    },
    {
      id: "author",
      label: key("reports.column.author"),
      kind: "person",
      column: "author",
    },
    {
      id: "created",
      label: key("reports.column.created"),
      kind: "date",
      column: "createdAt",
    },
    {
      id: "age",
      label: key("reports.column.created"),
      kind: "age",
      column: "createdAt",
      edges: [7, 30],
    },
  ],
  templates: [],
};
const lookup = (id: string) => (id === SAVED.id ? SAVED : undefined);

const draft = (over: Partial<ReportDraft> = {}): ReportDraft => ({
  source: SAVED.id,
  measure: "count",
  groupBy: "chart",
  bucket: "month",
  splitBy: null,
  filters: [],
  range: "all",
  rangeOn: null,
  chart: "bar",
  sort: "natural",
  ...over,
});

let h: Awaited<ReturnType<typeof createHarness>>;
const owner = person("u-owner");
const member = person("u-member");
const guest = person("u-guest");
const stranger = person("u-stranger");
/** The fixed roles the app has: an app without workspaces has its owner alone. */
const has = (role: string) => (ROLES as readonly string[]).includes(role);
/** Someone who may change reports: a member where the app has members, else the owner. */
const writer = has("member") ? member : owner;
const now = () => h.services.now();
const daysAgo = (d: number) => new Date(now().getTime() - d * 86_400_000);

async function report(id: string, workspaceId: string, over: Record<string, unknown> = {}) {
  await h.row("reports_report", {
    id,
    workspace_id: workspaceId,
    name: `Report ${id}`,
    source: SAVED.id,
    measure: "count",
    group_by: "chart",
    bucket: "month",
    filters: "[]",
    range: "all",
    chart: "bar",
    sort: "natural",
    pinned: false,
    created_at: daysAgo(1),
    updated_at: daysAgo(1),
    ...over,
  });
}

beforeAll(async () => {
  h = await createHarness();
  await h.member(owner, "ws-a", "owner");
  // A role the app lacks leaves its person outside ws-a, still a user the reports can name.
  await h.member(member, has("member") ? "ws-a" : "ws-c", has("member") ? "member" : "owner");
  await h.member(guest, has("guest") ? "ws-a" : "ws-c", has("guest") ? "guest" : "owner");
  await h.member(stranger, "ws-b", "owner");
  await report("r1", "ws-a", {
    chart: "bar",
    pinned: true,
    author: owner.id,
    created_at: daysAgo(3),
    updated_at: daysAgo(1),
  });
  await report("r2", "ws-a", {
    chart: "bar",
    author: member.id,
    created_at: daysAgo(10),
    updated_at: daysAgo(10),
  });
  await report("r3", "ws-a", {
    chart: "line",
    author: owner.id,
    created_at: daysAgo(45),
    updated_at: daysAgo(44),
  });
  await report("r4", "ws-a", {
    chart: "table",
    created_at: daysAgo(50),
    updated_at: daysAgo(50),
  });
  await report("r9", "ws-b", {
    chart: "line",
    created_at: daysAgo(2),
    updated_at: daysAgo(2),
  });
});
afterAll(() => h.close());

const scope = (workspaceId = "ws-a") => ({
  workspaceId,
  userId: owner.id,
  now: now(),
  db: h.db,
});
const figures = async (
  d: ReportDraft,
  can: (p: string) => boolean = () => true,
  workspaceId = "ws-a",
) => {
  const outcome = await outcomeOf(d, can, scope(workspaceId), lookup);
  if (outcome.status !== "ok") throw new Error(outcome.problem);
  return outcome.result;
};

describe("the report query", () => {
  it("counts only the workspace's rows, every enum value listed", async () => {
    const r = await figures(draft());
    expect(r.categories).toEqual(["bar", "line", "table"]);
    expect(r.series).toEqual([{ key: "value", values: [2, 1, 1] }]);
    expect(r.total).toBe(4);
    expect((await figures(draft(), () => true, "ws-b")).total).toBe(1);
  });

  it("filters, splits by a person and groups a flag", async () => {
    expect((await figures(draft({ filters: ["pinned:true"] }))).series[0]?.values).toEqual([
      1, 0, 0,
    ]);
    expect((await figures(draft({ filters: ["chart:line", "chart:table"] }))).total).toBe(2);
    const split = await figures(draft({ splitBy: "author" }));
    expect(split.series.map((s) => s.key).sort()).toEqual(["u-member", "u-owner", "~none"]);
    expect((await figures(draft({ groupBy: "pinned" }))).categories).toEqual(["true", "false"]);
  });

  it("groups by month and counts a period against the one before", async () => {
    const r = await figures(draft({ groupBy: "created", range: "last30", rangeOn: "created" }));
    expect(r.total).toBe(2);
    expect(r.previous).toBe(2);
    expect(r.series[0]?.values.reduce((a, b) => a + b, 0)).toBe(2);
  });

  it("puts each date in its age span", async () => {
    const r = await figures(draft({ groupBy: "age" }));
    expect(r.categories).toEqual(["ahead", "1-7", "8-30", "over-30"]);
    expect(r.series[0]?.values).toEqual([0, 1, 1, 2]);
  });

  it("measures the mean time between two dates", async () => {
    const r = await figures(draft({ measure: "edit", groupBy: "chart" }));
    expect(r.series[0]?.values[0]).toBeCloseTo(24, 5);
  });

  it("reads a column kept in minor units in major units", async () => {
    await h.row("reports_schedule", {
      id: "s-minor",
      workspace_id: "ws-a",
      report_id: "r1",
      frequency: "weekly",
      weekday: 1,
      month_day: 1,
      hour: 15,
      recipients: "[]",
      status: "paused",
      created_at: now(),
      updated_at: now(),
    });
    const hours: ReportSource = {
      ...SAVED,
      id: "test.hours",
      table: "reportsSchedule",
      measures: [
        {
          id: "hour",
          label: key("reports.schedule.hour"),
          op: "sum",
          column: "hour",
          format: "number",
          minorDigits: 1,
        },
      ],
      dimensions: [
        {
          id: "status",
          label: key("reports.column.status"),
          kind: "enum",
          column: "status",
          values: {
            active: key("reports.schedule.status.active"),
            paused: key("reports.schedule.status.paused"),
          },
        },
      ],
    };
    const outcome = await outcomeOf(
      { ...draft(), source: "test.hours", measure: "hour", groupBy: "status" },
      () => true,
      scope(),
      () => hours,
    );
    expect(outcome.status === "ok" && outcome.result.total).toBe(1.5);
    await h.pg.query("delete from reports_schedule where id = 's-minor'");
  });

  it("answers no-access, not figures, to a reader without the source's permission", async () => {
    await expect(outcomeOf(draft(), () => false, scope(), lookup)).resolves.toEqual({
      status: "problem",
      problem: "no-access",
    });
  });

  it("answers unknown-source for a source naming a column its table lacks", async () => {
    const broken: ReportSource = {
      ...SAVED,
      dimensions: [{ ...SAVED.dimensions[0]!, column: "colour" }],
    };
    await expect(
      outcomeOf(
        draft(),
        () => true,
        scope(),
        () => broken,
      ),
    ).resolves.toEqual({ status: "problem", problem: "unknown-source" });
  });
});

describe("the reports APIs", () => {
  it("runs a report whose source the app lacks as unknown-source, for any reader", async () => {
    for (const who of has("guest") ? [owner, guest] : [owner]) {
      const row = await call(
        appRouter.reports.reports.run,
        { id: "r1" },
        { context: await h.as(who, "ws-a") },
      );
      expect(readOutcome(row.result)).toEqual({
        status: "problem",
        problem: "unknown-source",
      });
    }
  });

  it("never runs another workspace's report", async () => {
    await expect(
      call(appRouter.reports.reports.run, { id: "r9" }, { context: await h.as(owner, "ws-a") }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("stores no outcome: the report's row keeps no result", async () => {
    const row = await call(
      appRouter.reports.reports.get,
      { id: "r1" },
      { context: await h.as(owner, "ws-a") },
    );
    expect(row.result).toBeNull();
  });

  it("copies a report for the caller, unpinned", async () => {
    const copy = await call(
      appRouter.reports.reports.duplicate,
      { id: "r1" },
      { context: await h.as(writer, "ws-a") },
    );
    expect(copy).toMatchObject({
      name: "Report r1 (copy)",
      pinned: false,
      author: writer.id,
    });
    expect(copy.id).not.toBe("r1");
  });

  it.runIf(has("guest"))("refuses a guest's export and copy", async () => {
    const ctx = await h.as(guest, "ws-a");
    await expect(
      call(appRouter.reports.reports.export, { id: "r1" }, { context: ctx }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      call(appRouter.reports.reports.duplicate, { id: "r1" }, { context: ctx }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("deletes a report with its schedules", async () => {
    const ctx = await h.as(owner, "ws-a");
    await call(
      appRouter.reports.schedules.create,
      { report: "r4", recipients: [owner.id] },
      { context: ctx },
    );
    await call(appRouter.reports.reports.discard, { id: "r4" }, { context: ctx });
    const left = await call(appRouter.reports.schedules.list, {}, { context: ctx });
    expect(left.rows.filter((s) => s.report === "r4")).toEqual([]);
    await expect(
      call(appRouter.reports.reports.get, { id: "r4" }, { context: ctx }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("pauses and resumes a schedule", async () => {
    const ctx = await h.as(owner, "ws-a");
    const s = await call(
      appRouter.reports.schedules.create,
      { report: "r2", recipients: [owner.id] },
      { context: ctx },
    );
    expect(
      (await call(appRouter.reports.schedules.pause, { id: s.id }, { context: ctx })).status,
    ).toBe("paused");
    expect(
      (await call(appRouter.reports.schedules.resume, { id: s.id }, { context: ctx })).status,
    ).toBe("active");
  });
});

describe("scheduled emails", () => {
  const outbox = async () =>
    (
      await h.pg.query<{ kind: string; recipient: string }>(
        "select kind, recipient from shell_outbox where kind = 'reports.scheduled' order by recipient",
      )
    ).rows;

  it("emails each recipient who is a member and may read reports, and no one else", async () => {
    const ctx = await h.as(owner, "ws-a");
    const s = await call(
      appRouter.reports.schedules.create,
      { report: "r3", recipients: [owner.id, guest.id, stranger.id, "u-gone"] },
      { context: ctx },
    );
    const before = (await outbox()).length;
    const sent = await call(appRouter.reports.schedules.send, { id: s.id }, { context: ctx });
    expect(sent.lastSentAt).not.toBeNull();
    const after = (await outbox()).slice(before);
    expect(after.map((m) => m.recipient).sort()).toEqual(
      (has("guest") ? [guest.email, owner.email] : [owner.email]).sort(),
    );
  });

  it("sends a due schedule from the hourly job once, and not again in the same slot", async () => {
    const { rt } = await h.as(owner, "ws-a");
    await call(
      appRouter.reports.schedules.create,
      {
        report: "r1",
        recipients: [writer.id],
        frequency: "daily",
        hour: now().getUTCHours(),
      },
      { context: await h.as(owner, "ws-a") },
    );
    await h.pg.query("update reports_schedule set created_at = $1 where report_id = 'r1'", [
      daysAgo(2),
    ]);
    expect((await deliverDue(rt)).sent).toBeGreaterThanOrEqual(1);
    expect((await deliverDue(rt)).sent).toBe(0);
  });
});
