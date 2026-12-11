import { and, eq, inArray } from "drizzle-orm";
import { BILLING } from "../../../generated/config";
import { resolveAccess } from "../../../shell/server/access";
import { t, tables, type CopyKey, type RuntimeContext } from "../../../shell/api/server";
import { sourceById } from "../shared/catalog";
import { resolveDefinition } from "../shared/definition";
import { reportEmail } from "../shared/email";
import type { Translate } from "../shared/labels";
import { isDue } from "../shared/schedule";
import { draftFor, outcomeOf } from "./actions";
import { reportRow, scheduleRow, type ReportRecord, type ScheduleRecord } from "./rows";

/** The app's copy, as the email is written on the server. */
const translate: Translate = (key, params) => t(key as CopyKey, params);

type Message = Parameters<RuntimeContext["send"]>[0];

/**
 * The emails of a schedule's report: one to each recipient who is still a member and may read the report and its
 * source, each with the figures their own permissions allow; anyone else gets none. Reads only, through `rt.db`.
 */
export async function scheduleEmails(
  rt: RuntimeContext,
  schedule: ScheduleRecord,
  report: ReportRecord,
): Promise<Message[]> {
  const s = scheduleRow(schedule);
  if (!s.recipients.length) return [];
  const people = await rt.db
    .select({ id: tables.user.id, name: tables.user.name, email: tables.user.email })
    .from(tables.user)
    .innerJoin(tables.shellMember, eq(tables.shellMember.userId, tables.user.id))
    .where(eq(tables.shellMember.workspaceId, rt.workspaceId));
  const names = new Map(people.map((p) => [p.id, p.name]));
  const draft = draftFor(report);
  const resolution = draft ? resolveDefinition(draft, sourceById(draft.source)) : null;
  const resolved = resolution?.ok ? resolution.report : null;
  const name = reportRow(report).name;
  const out: Message[] = [];
  for (const person of people.filter((p) => s.recipients.includes(p.id))) {
    const access = await resolveAccess(rt.db, person, rt.workspaceId);
    if (!access || access.workspaceId !== rt.workspaceId || !access.permissions.has("reports.read"))
      continue;
    const outcome = await outcomeOf(draft, (p) => access.permissions.has(p), {
      workspaceId: rt.workspaceId,
      userId: person.id,
      now: rt.now(),
      db: rt.db,
    });
    // A recipient who may no longer read the source gets nothing, rather than an email saying so.
    if (outcome.status === "problem" && outcome.problem === "no-access") continue;
    const email = reportEmail(
      { name, frequency: s.frequency, report: resolved, outcome },
      { t: translate, currency: BILLING.currency, people: names },
    );
    out.push({
      adapter: "email",
      kind: "reports.scheduled",
      recipient: person.email,
      payload: { ...email, path: `/reports/${report.id}` },
      redact: false,
    });
  }
  return out;
}

/** Every hour, in each workspace: sends each active schedule whose slot has passed since it last went out. */
export async function deliverDue(rt: RuntimeContext) {
  const t = tables.reportsSchedule;
  const active = await rt.db
    .select()
    .from(t)
    .where(and(eq(t.workspaceId, rt.workspaceId), eq(t.status, "active")));
  const now = rt.now();
  const due = active.filter((row) =>
    isDue({ ...scheduleRow(row), lastSentAt: row.lastSentAt, createdAt: row.createdAt }, now),
  );
  if (!due.length) return { sent: 0 };
  const r = tables.reportsReport;
  const reports = await rt.db
    .select()
    .from(r)
    .where(
      and(
        eq(r.workspaceId, rt.workspaceId),
        inArray(
          r.id,
          due.map((d) => d.reportId),
        ),
      ),
    );
  let sent = 0;
  for (const schedule of due) {
    const report = reports.find((x) => x.id === schedule.reportId);
    if (!report) continue;
    // Read first: PGlite answers one query at a time, so nothing reads beside the open transaction.
    const emails = await scheduleEmails(rt, schedule, report);
    // Marked sent with the emails in one transaction: they go out only once it commits, and never twice.
    await rt.write(async (tx) => {
      await tx
        .update(t)
        .set({ lastSentAt: now, updatedAt: now })
        .where(and(eq(t.workspaceId, rt.workspaceId), eq(t.id, schedule.id)));
      for (const m of emails) rt.send(m);
    });
    sent += emails.length;
  }
  return { sent };
}
