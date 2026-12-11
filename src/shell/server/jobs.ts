import type { PgBoss } from "pg-boss";
import { PERMISSIONS } from "../../generated/server-registry";
import {
  createRuntimeContext,
  type Access,
  type ModeServices,
  type RuntimeContext,
} from "./runtime";

/** A cron's allowed values per field, parsed by the compiler; null where the field is `*`. */
export interface CronFields {
  /** Minutes 0 to 59. */
  minute: readonly number[] | null;
  /** Hours 0 to 23. */
  hour: readonly number[] | null;
  /** Days of the month 1 to 31. */
  dayOfMonth: readonly number[] | null;
  /** Months 1 to 12. */
  month: readonly number[] | null;
  /** Days of the week 0 (Sunday) to 6. */
  dayOfWeek: readonly number[] | null;
}

/** A scheduled job: its cron on the mode's clock, and the handler run once per workspace. */
export interface JobHandler {
  id: string;
  /** A cron on the mode's clock; null for a job that runs after an API. */
  schedule: string | null;
  /** `schedule` parsed, for a runner that follows its own clock (the demo); null when `schedule` is. */
  cron: CronFields | null;
  /** The API whose commit enqueues the job, with the record it wrote. */
  after: string | null;
  batchSize: number;
  run: (rt: RuntimeContext, data?: AfterApi) => Promise<unknown>;
}

/** What an API's commit hands the job it enqueues. */
export interface AfterApi {
  recordId: string | null;
  /** For an update or an action, the record as the API read it before writing; null otherwise. */
  before?: Record<string, unknown> | null;
  workspaceId: string;
  demoSessionId: string | null;
}

/** One workspace a job runs in, and how to enter it (the demo serialises each session's work). */
export interface JobScope {
  workspaceId: string;
  demoSessionId: string | null;
  enter: <T>(fn: () => Promise<T>) => Promise<T>;
}

/** A job acts for the system: every permission, every entitlement, no person. */
export const systemAccess = (workspaceId: string): Access => ({
  workspaceId,
  role: "system",
  permissions: new Set(PERMISSIONS),
  entitlements: "all",
  limits: new Map(),
});

/** pg-boss queue names allow letters, digits, dashes and underscores. */
export const queueOf = (id: string) => id.replace(/[^A-Za-z0-9_-]/g, "_");

/** Runs a job once in one workspace as the system; a failure is logged, never thrown, so the next workspace runs. */
export function runJobIn(
  services: ModeServices,
  job: JobHandler,
  scope: JobScope,
  data?: AfterApi,
): Promise<void> {
  return scope
    .enter(async () => {
      const rt = createRuntimeContext(
        services,
        { workspaceId: scope.workspaceId, demoSessionId: scope.demoSessionId },
        null,
        systemAccess(scope.workspaceId),
        "job",
      );
      await job.run(rt, data);
    })
    .catch((e: unknown) => console.error(`job ${job.id} failed in ${scope.workspaceId}:`, e));
}

const MINUTE = 60_000;
const matches = (allowed: readonly number[] | null, v: number) =>
  allowed === null || allowed.includes(v);

/**
 * Every instant in (after, until] the cron names, in order, read in UTC (the zone pg-boss schedules
 * in). With both day fields restricted a day matches either one, as in cron.
 */
export function cronTimes(cron: CronFields, after: number, until: number): number[] {
  const out: number[] = [];
  for (let t = Math.floor(after / MINUTE) * MINUTE + MINUTE; t <= until; t += MINUTE) {
    const d = new Date(t);
    const dom = matches(cron.dayOfMonth, d.getUTCDate());
    const dow = matches(cron.dayOfWeek, d.getUTCDay());
    const day = cron.dayOfMonth !== null && cron.dayOfWeek !== null ? dom || dow : dom && dow;
    if (
      day &&
      matches(cron.month, d.getUTCMonth() + 1) &&
      matches(cron.hour, d.getUTCHours()) &&
      matches(cron.minute, d.getUTCMinutes())
    )
      out.push(t);
  }
  return out;
}

/**
 * Schedules every job on pg-boss and runs each due job in every workspace `scopes` lists. A handler that fails in
 * one workspace is logged and the job goes on to the next, so one workspace's bad row never stops the others.
 */
export async function startJobs(
  boss: PgBoss,
  services: ModeServices,
  jobs: readonly JobHandler[],
  scopes: () => Promise<readonly JobScope[]>,
  /** How to enter one workspace for a job an API enqueued (the demo enters the request's session). */
  scopeOf: (data: AfterApi) => JobScope,
): Promise<void> {
  for (const job of jobs) {
    const queue = queueOf(job.id);
    await boss.createQueue(queue);
    if (job.schedule) {
      await boss.schedule(queue, job.schedule);
      await boss.work(queue, { batchSize: job.batchSize }, async () => {
        for (const scope of await scopes()) await runJobIn(services, job, scope);
      });
    } else {
      await boss.work<AfterApi>(queue, { batchSize: job.batchSize }, async (batch) => {
        for (const item of batch) await runJobIn(services, job, scopeOf(item.data), item.data);
      });
    }
  }
}
