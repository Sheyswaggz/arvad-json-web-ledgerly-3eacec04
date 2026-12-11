import { and, eq } from "drizzle-orm";
import { ORPCError, tables, type RuntimeContext } from "../../../shell/api/server";
import { BUCKETS, CHART_KINDS, RANGE_PRESETS, SORT_ORDERS } from "../shared/source";

// The reports tables' records as their API rows, and the reads every handler starts from.

export type ReportRecord = typeof tables.reportsReport.$inferSelect;
export type ScheduleRecord = typeof tables.reportsSchedule.$inferSelect;

/** The value when it is one of the allowed ones, else the fallback: a stored value outside the set never leaves. */
function oneOf<const T extends string>(allowed: readonly T[], value: string, fallback: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

const FREQUENCIES = ["daily", "weekly", "monthly"] as const;
const STATUSES = ["active", "paused"] as const;

const tags = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

/** A report record as its Row, with the run's outcome in `result` when there is one. */
export function reportRow(r: ReportRecord, result: string | null = null) {
  return {
    id: r.id,
    name: r.name,
    description: r.description ?? null,
    source: r.source,
    measure: r.measure,
    groupBy: r.groupBy,
    bucket: oneOf(BUCKETS, r.bucket, "month"),
    splitBy: r.splitBy ?? null,
    filters: tags(r.filters),
    range: oneOf(RANGE_PRESETS, r.range, "all"),
    rangeOn: r.rangeOn ?? null,
    chart: oneOf(CHART_KINDS, r.chart, "bar"),
    sort: oneOf(SORT_ORDERS, r.sort, "natural"),
    pinned: r.pinned,
    author: r.author ?? null,
    result,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

/** A schedule record as its Row. */
export function scheduleRow(r: ScheduleRecord) {
  return {
    id: r.id,
    report: r.reportId,
    frequency: oneOf(FREQUENCIES, r.frequency, "weekly"),
    weekday: r.weekday,
    monthDay: r.monthDay,
    hour: r.hour,
    recipients: tags(r.recipients),
    status: oneOf(STATUSES, r.status, "paused"),
    lastSentAt: r.lastSentAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

/** One report of the request's workspace, or NOT_FOUND. */
export async function loadReport(
  rt: Pick<RuntimeContext, "db" | "workspaceId">,
  id: string,
): Promise<ReportRecord> {
  const t = tables.reportsReport;
  const [row] = await rt.db
    .select()
    .from(t)
    .where(and(eq(t.workspaceId, rt.workspaceId), eq(t.id, id)))
    .limit(1);
  if (!row) throw new ORPCError("NOT_FOUND");
  return row;
}

/** One schedule of the request's workspace, or NOT_FOUND. */
export async function loadSchedule(
  rt: Pick<RuntimeContext, "db" | "workspaceId">,
  id: string,
): Promise<ScheduleRecord> {
  const t = tables.reportsSchedule;
  const [row] = await rt.db
    .select()
    .from(t)
    .where(and(eq(t.workspaceId, rt.workspaceId), eq(t.id, id)))
    .limit(1);
  if (!row) throw new ORPCError("NOT_FOUND");
  return row;
}
