// Generated from the app definition; regenerate instead of editing.
import type { JobHandler } from "../shell/server/jobs";
import { numberInvoice as invoicesNumberInvoiceJob } from "../features/invoices/server/jobs";
import { numberEstimate as invoicesNumberEstimateJob } from "../features/invoices/server/jobs";
import { nightly as invoicesNightlyJob } from "../features/invoices/server/jobs";
import { deliverDue as reportsDeliverJob } from "../domains/reports/server/deliver";
import { inboxDigest as shellInboxDigestJob } from "../shell/facets/inbox/server/digest";
import { pushRetention as shellPushRetentionJob } from "../shell/server/retention";
import { hookRetention as shellHooksRetentionJob } from "../shell/server/retention";

/** Every job and its handler: on a schedule, or after an API. */
export const JOB_HANDLERS: readonly JobHandler[] = [
  {
    id: "invoices.numberInvoice",
    schedule: null,
    cron: null,
    after: "invoices.invoices.create",
    batchSize: 5,
    run: invoicesNumberInvoiceJob,
  },
  {
    id: "invoices.numberEstimate",
    schedule: null,
    cron: null,
    after: "invoices.estimates.create",
    batchSize: 5,
    run: invoicesNumberEstimateJob,
  },
  {
    id: "invoices.nightly",
    schedule: "0 2 * * *",
    cron: { minute: [0], hour: [2], dayOfMonth: null, month: null, dayOfWeek: null },
    after: null,
    batchSize: 1,
    run: invoicesNightlyJob,
  },
  {
    id: "reports.deliver",
    schedule: "0 * * * *",
    cron: { minute: [0], hour: null, dayOfMonth: null, month: null, dayOfWeek: null },
    after: null,
    batchSize: 5,
    run: reportsDeliverJob,
  },
  {
    id: "shell.inbox.digest",
    schedule: "0 7 * * *",
    cron: { minute: [0], hour: [7], dayOfMonth: null, month: null, dayOfWeek: null },
    after: null,
    batchSize: 1,
    run: shellInboxDigestJob,
  },
  {
    id: "shell.push.retention",
    schedule: "30 3 * * *",
    cron: { minute: [30], hour: [3], dayOfMonth: null, month: null, dayOfWeek: null },
    after: null,
    batchSize: 1,
    run: shellPushRetentionJob,
  },
  {
    id: "shell.hooks.retention",
    schedule: "45 3 * * *",
    cron: { minute: [45], hour: [3], dayOfMonth: null, month: null, dayOfWeek: null },
    after: null,
    batchSize: 1,
    run: shellHooksRetentionJob,
  },
];
