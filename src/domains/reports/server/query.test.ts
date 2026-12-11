// Reference dimensions and money currencies against the app's own migrated database. The test sources read the
// domain's own tables and the shell's files, so the checks hold in any app with the domain.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BILLING } from "../../../generated/config";
import type { MessageKey } from "../../../shell/api/client";
import type { ReportDraft } from "../shared/definition";
import { OTHER } from "../shared/result";
import type { ReportMeasure, ReportSource } from "../shared/source";
import { outcomeOf } from "./actions";
import { createHarness, person } from "./test-harness";

const key = (k: string) => k as MessageKey;

/** Schedules by the report each sends: a reference to another table of the domain. */
const SCHEDULES: ReportSource = {
  id: "test.schedules",
  label: key("reports.list.title"),
  description: key("reports.list.lead"),
  module: key("reports.nav"),
  table: "reportsSchedule",
  owner: "workspace",
  permission: "reports.read",
  measures: [{ id: "count", label: key("reports.figures.total"), op: "count" }],
  dimensions: [
    {
      id: "report",
      label: key("reports.column.name"),
      kind: "ref",
      column: "reportId",
      table: "reportsReport",
      name: "name",
      permission: "reports.read",
      order: ["createdAt"],
    },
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
  templates: [],
};

/** Files whose size stands for an amount in minor units and whose type for its currency. */
const files = (measure: Partial<Extract<ReportMeasure, { column: string }>>): ReportSource => ({
  ...SCHEDULES,
  id: "test.files",
  table: "shellFile",
  measures: [
    {
      id: "amount",
      label: key("reports.figures.total"),
      op: "sum",
      column: "size",
      format: "money",
      ...measure,
    },
  ],
  dimensions: [
    {
      id: "type",
      label: key("reports.column.name"),
      kind: "enum",
      column: "type",
      values: {
        USD: key("reports.value.none"),
        JPY: key("reports.value.none"),
      },
    },
  ],
});

let h: Awaited<ReturnType<typeof createHarness>>;
const owner = person("q-owner");
const now = () => h.services.now();
const daysAgo = (d: number) => new Date(now().getTime() - d * 86_400_000);

async function report(id: string, workspaceId: string, name: string, age: number) {
  await h.row("reports_report", {
    id,
    workspace_id: workspaceId,
    name,
    source: SCHEDULES.id,
    measure: "count",
    group_by: "report",
    bucket: "month",
    filters: "[]",
    range: "all",
    chart: "bar",
    sort: "natural",
    pinned: false,
    created_at: daysAgo(age),
    updated_at: daysAgo(age),
  });
}

async function schedule(id: string, reportId: string, status = "active") {
  await h.row("reports_schedule", {
    id,
    workspace_id: "ws-a",
    report_id: reportId,
    frequency: "weekly",
    weekday: 1,
    month_day: 1,
    hour: 9,
    recipients: "[]",
    status,
    created_at: now(),
    updated_at: now(),
  });
}

async function file(id: string, workspaceId: string, currency: string, size: number) {
  await h.row("shell_file", {
    key: id,
    workspace_id: workspaceId,
    name: id,
    type: currency,
    size,
    created_at: now(),
  });
}

beforeAll(async () => {
  h = await createHarness();
  await h.member(owner, "ws-a", "owner");
  await h.member(owner, "ws-b", "owner");
  await report("ra1", "ws-a", "Alpha", 3);
  await report("ra3", "ws-a", "Gamma", 2);
  await report("ra2", "ws-a", "Beta", 1);
  await report("rb1", "ws-b", "Secret", 1);
  await schedule("s1", "ra2");
  await schedule("s2", "ra2", "paused");
  await schedule("s3", "ra1");
  // A reference to another workspace's record, which the foreign key would refuse: written with its checks off.
  await h.pg.exec("set session_replication_role = replica");
  await schedule("s4", "rb1");
  await h.pg.exec("set session_replication_role = origin");
  await file("f1", "ws-a", "USD", 1250);
  await file("f2", "ws-a", "USD", 750);
  await file("f3", "ws-a", "JPY", 3000);
  await file("f4", "ws-b", "JPY", 999);
});
afterAll(() => h.close());

const draft = (source: ReportSource, over: Partial<ReportDraft> = {}): ReportDraft => ({
  source: source.id,
  measure: source.measures[0]!.id,
  groupBy: source.dimensions[0]!.id,
  bucket: "month",
  splitBy: null,
  filters: [],
  range: "all",
  rangeOn: null,
  chart: "bar",
  sort: "natural",
  ...over,
});

async function run(
  source: ReportSource,
  over: Partial<ReportDraft> = {},
  can: (p: string) => boolean = () => true,
) {
  return outcomeOf(
    draft(source, over),
    can,
    { workspaceId: "ws-a", userId: owner.id, now: now(), db: h.db },
    (id) => (id === source.id ? source : undefined),
  );
}

async function figures(...args: Parameters<typeof run>) {
  const outcome = await run(...args);
  if (outcome.status !== "ok") throw new Error(outcome.problem);
  return outcome.result;
}

describe("a reference dimension", () => {
  it("names the workspace's records in their order and counts any other reference as Other", async () => {
    const r = await figures(SCHEDULES);
    expect(r.categories).toEqual(["ra1", "ra2", OTHER]);
    expect(r.series[0]?.values).toEqual([1, 2, 1]);
    expect(r.labels).toEqual({ ra1: "Alpha", ra2: "Beta" });
    expect(JSON.stringify(r)).not.toContain("Secret");
  });

  it("lists every readable record when the dimension asks, zero where nothing refers to one", async () => {
    const every: ReportSource = {
      ...SCHEDULES,
      dimensions: SCHEDULES.dimensions.map((d) => (d.kind === "ref" ? { ...d, every: true } : d)),
    };
    const r = await figures(every);
    expect(r.categories).toEqual(["ra1", "ra3", "ra2", OTHER]);
    expect(r.series[0]?.values).toEqual([1, 0, 2, 1]);
    expect(Object.values(r.labels ?? {})).toEqual(["Alpha", "Gamma", "Beta"]);
  });

  it("names nothing for a reader without the referenced entity's permission", async () => {
    const guarded: ReportSource = {
      ...SCHEDULES,
      dimensions: SCHEDULES.dimensions.map((d) =>
        d.kind === "ref" ? { ...d, permission: "reports.write" } : d,
      ),
    };
    const blind = await figures(guarded, {}, (p) => p === "reports.read");
    expect(blind.categories).toEqual([OTHER]);
    expect(blind.series[0]?.values).toEqual([4]);
    expect(blind.labels).toBeUndefined();
  });

  it("splits by a reference in the records' order", async () => {
    const r = await figures(SCHEDULES, {
      groupBy: "status",
      splitBy: "report",
    });
    expect(r.series.map((s) => s.key)).toEqual(["ra1", "ra2", OTHER]);
    expect(r.series.find((s) => s.key === "ra2")?.values).toEqual([1, 1]);
    expect(r.labels).toEqual({ ra1: "Alpha", ra2: "Beta" });
  });
});

describe("a money measure", () => {
  it("is in the app's billing currency when the source names none", async () => {
    const r = await figures(files({ minorDigits: 2 }));
    expect(r.total).toBe(50);
    expect(r.money).toEqual({ currency: BILLING.currency, excluded: 0 });
  });

  it("counts the rows in the currency most are in, in that currency's minor unit", async () => {
    const r = await figures(files({ minorDigits: "currency", currency: { column: "type" } }));
    expect(r.total).toBe(20);
    expect(r.series[0]?.values).toEqual([20, 0]);
    expect(r.money).toEqual({ currency: "USD", excluded: 1 });
  });

  it("counts the rows in the workspace setting's currency when the source names one", async () => {
    await h.row("shell_preference", {
      workspace_id: "ws-a",
      user_id: "",
      key: "test.currency",
      value: JSON.stringify("JPY"),
      updated_at: now(),
    });
    const r = await figures(
      files({
        minorDigits: "currency",
        currency: { column: "type", setting: "test.currency" },
      }),
    );
    expect(r.total).toBe(3000);
    expect(r.money).toEqual({ currency: "JPY", excluded: 2 });
    const all = await figures(
      files({
        minorDigits: "currency",
        currency: { setting: "test.currency" },
      }),
    );
    expect(all.total).toBe(5000);
    expect(all.money).toEqual({ currency: "JPY", excluded: 0 });
  });

  it("fails closed on a setting or a config value the app lacks", async () => {
    expect(await run(files({ currency: { setting: "test.nothing" } }))).toEqual({
      status: "problem",
      problem: "unknown-source",
    });
    expect(await run(files({ currency: { config: "nomodule.currency" } }))).toEqual({
      status: "problem",
      problem: "unknown-source",
    });
  });
});
