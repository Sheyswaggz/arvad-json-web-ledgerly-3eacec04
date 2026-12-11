import { and, eq } from "drizzle-orm";
import { t, tables, type RuntimeContext, type SignedInUser } from "../../../shell/api/server";
import { sourceById } from "../shared/catalog";
import { draftOf, resolveDefinition, type ReportDraft } from "../shared/definition";
import { OUTCOME_MAX, okOutcome, problemOutcome, type Outcome } from "../shared/outcome";
import type { ReportSource } from "../shared/source";
import { runQuery, SourceTableError, type QueryScope } from "./query";
import { loadReport, loadSchedule, reportRow, scheduleRow, type ReportRecord } from "./rows";
import { scheduleEmails } from "./deliver";

type Authed = RuntimeContext & { user: SignedInUser };

/** The definition fields a run may change for itself without saving them: the builder's draft. */
interface DraftInput {
  id: string;
  measure?: string;
  groupBy?: string;
  bucket?: string;
  splitBy?: string | null;
  filters?: string[];
  range?: string;
  rangeOn?: string | null;
  chart?: string;
  sort?: string;
}

/** The saved report's definition with a draft's fields over it; null when the mix is not a definition. */
export function draftFor(
  record: ReportRecord,
  input: Partial<DraftInput> = {},
): ReportDraft | null {
  const row = reportRow(record);
  return draftOf({
    source: row.source,
    measure: input.measure ?? row.measure,
    groupBy: input.groupBy ?? row.groupBy,
    bucket: input.bucket ?? row.bucket,
    splitBy: input.splitBy !== undefined ? input.splitBy : row.splitBy,
    filters: input.filters ?? row.filters,
    range: input.range ?? row.range,
    rangeOn: input.rangeOn !== undefined ? input.rangeOn : row.rangeOn,
    chart: input.chart ?? row.chart,
    sort: input.sort ?? row.sort,
  });
}

/**
 * A definition's outcome for one reader: the figures, or why there are none. `can` is the reader's permission
 * check; a source whose permission they lack yields no-access, never figures, and a referenced entity whose
 * permission they lack names none of its records. `lookup` finds the source (the present modules' by default).
 */
export async function outcomeOf(
  draft: ReportDraft | null,
  can: (permission: string) => boolean,
  scope: Omit<QueryScope, "can">,
  lookup: (id: string) => ReportSource | undefined = sourceById,
): Promise<Outcome> {
  if (!draft) return problemOutcome("invalid");
  const resolution = resolveDefinition(draft, lookup(draft.source));
  if (!resolution.ok) return problemOutcome(resolution.problem);
  if (!can(resolution.report.source.permission)) return problemOutcome("no-access");
  try {
    return okOutcome(await runQuery(resolution.report, { ...scope, can }), scope.now);
  } catch (e) {
    // A source whose table or columns are not the app's cannot run; any other failure is the server's.
    if (e instanceof SourceTableError) return problemOutcome("unknown-source");
    throw e;
  }
}

const scopeOf = (rt: Authed): Omit<QueryScope, "can"> => ({
  workspaceId: rt.workspaceId,
  userId: rt.user.id,
  now: rt.now(),
  db: rt.db,
});

/** The outcome as the row's `result`; an outcome past the field's bound reads as invalid rather than being cut. */
const encode = (outcome: Outcome) => {
  const json = JSON.stringify(outcome);
  return json.length <= OUTCOME_MAX ? json : JSON.stringify(problemOutcome("invalid"));
};

/** Runs a saved report, or the builder's unsaved draft of it, for the caller; nothing is stored. */
export async function run(rt: Authed, input: DraftInput) {
  const record = await loadReport(rt, input.id);
  const outcome = await outcomeOf(draftFor(record, input), (p) => rt.can(p), scopeOf(rt));
  return reportRow(record, encode(outcome));
}

/** Runs a saved report for a download: the same figures as a run, under the export permission and its own audit event. */
export async function exportReport(rt: Authed, input: { id: string }) {
  const record = await loadReport(rt, input.id);
  const outcome = await outcomeOf(draftFor(record), (p) => rt.can(p), scopeOf(rt));
  return reportRow(record, encode(outcome));
}

const copyName = (name: string) => t("reports.copy.name", { name }).slice(0, 80);

/** Copies a report into a new one the caller owns, unpinned and without schedules; answers with the copy. */
export async function duplicate(rt: Authed, input: { id: string }) {
  const record = await loadReport(rt, input.id);
  const now = rt.now();
  const [copy] = await rt.write((tx) =>
    tx
      .insert(tables.reportsReport)
      .values({
        ...record,
        id: rt.newId("reports-report"),
        workspaceId: rt.workspaceId,
        name: copyName(record.name),
        pinned: false,
        author: rt.user.id,
        result: null,
        createdAt: now,
        updatedAt: now,
      })
      .returning(),
  );
  if (!copy) throw new Error("the copy was not written");
  return reportRow(copy);
}

/** Deletes a report and every schedule that sends it, in one transaction. */
export async function discard(rt: Authed, input: { id: string }) {
  await loadReport(rt, input.id);
  await rt.write(async (tx) => {
    const s = tables.reportsSchedule;
    await tx.delete(s).where(and(eq(s.workspaceId, rt.workspaceId), eq(s.reportId, input.id)));
    const r = tables.reportsReport;
    await tx.delete(r).where(and(eq(r.workspaceId, rt.workspaceId), eq(r.id, input.id)));
  });
  return { ok: true as const };
}

async function setStatus(rt: Authed, id: string, status: "active" | "paused") {
  await loadSchedule(rt, id);
  const t = tables.reportsSchedule;
  const [row] = await rt.write((tx) =>
    tx
      .update(t)
      .set({ status, updatedAt: rt.now() })
      .where(and(eq(t.workspaceId, rt.workspaceId), eq(t.id, id)))
      .returning(),
  );
  if (!row) throw new Error("the schedule was not written");
  rt.push.publish("reports.schedules");
  return scheduleRow(row);
}

/** Stops a schedule sending until it is resumed. */
export const pause = (rt: Authed, input: { id: string }) => setStatus(rt, input.id, "paused");

/** Starts a paused schedule again from its next slot. */
export const resume = (rt: Authed, input: { id: string }) => setStatus(rt, input.id, "active");

/** Sends a schedule's report to its recipients now, outside its timing; its next slot still sends. */
export async function sendNow(rt: Authed, input: { id: string }) {
  const schedule = await loadSchedule(rt, input.id);
  const report = await loadReport(rt, schedule.reportId);
  const emails = await scheduleEmails(rt, schedule, report);
  const t = tables.reportsSchedule;
  const [row] = await rt.write((tx) =>
    tx
      .update(t)
      .set({ lastSentAt: rt.now(), updatedAt: rt.now() })
      .where(and(eq(t.workspaceId, rt.workspaceId), eq(t.id, input.id)))
      .returning(),
  );
  if (!row) throw new Error("the schedule was not written");
  for (const m of emails) rt.send(m);
  rt.push.publish("reports.schedules");
  return scheduleRow(row);
}
