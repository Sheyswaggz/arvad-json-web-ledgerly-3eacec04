// Generated from the app definition; regenerate instead of editing.
import type { NotificationKindExtension } from "../shell/api/extensions";
import { copy } from "../custom/copy";
import { notificationKinds } from "../custom/notifications";
export const GRANTS: Record<string, readonly string[]> = {
  owner: [
    "shell.settings.workspace",
    "invoices.write",
    "invoices.collect",
    "invoices.manage",
    "accounting.read",
    "accounting.manage",
    "reports.read",
    "reports.write",
    "reports.export",
    "reports.schedule",
  ],
};
export const PERMISSIONS: readonly string[] = [
  "shell.settings.workspace",
  "invoices.write",
  "invoices.collect",
  "invoices.manage",
  "accounting.read",
  "accounting.manage",
  "reports.read",
  "reports.write",
  "reports.export",
  "reports.schedule",
];
export const AUDIT_BY_API: Record<string, string> = {};
export const NOTIFY_BY_API: Record<
  string,
  readonly {
    kind: string;
    to: { field: string } | "admins" | "members";
    channels: readonly ("inApp" | "email")[];
    defaultOn: boolean;
    message: string;
    detail: string | null;
  }[]
> = {
  "invoices.invoices.create": [
    {
      kind: "invoices.drafted",
      to: "admins",
      channels: ["inApp", "email"],
      defaultOn: true,
      message: "{{name}} started an invoice: {{title}}",
      detail: "/invoices/$invoiceId",
    },
  ],
  "invoices.estimates.accept": [
    {
      kind: "invoices.estimateAccepted",
      to: { field: "owner" },
      channels: ["inApp"],
      defaultOn: true,
      message: "{{name}} marked {{title}} accepted",
      detail: "/invoices/estimates/$estimateId",
    },
  ],
  "invoices.invoices.applyPayments": [
    {
      kind: "invoices.paid",
      to: { field: "owner" },
      channels: ["inApp", "email"],
      defaultOn: true,
      message: "{{name}} applied a payment to {{title}}",
      detail: "/invoices/$invoiceId",
    },
  ],
};
/** The kinds job code raises (`raise` in the shell's server API), by kind id: the job that declares it and its delivery. */
export const RAISED_BY_JOB = {} as const satisfies Record<
  string,
  {
    job: string;
    to: { field: string } | "admins" | "members";
    channels: readonly ("inApp" | "email")[];
    defaultOn: boolean;
    message: string;
    detail: string | null;
  }
>;
export const ENTITLEMENTS: readonly string[] = [];
/** The checklist's items: each done by a recorded action or by its count source passing zero. */
export const ONBOARDING_DONE: readonly { id: string; source?: readonly string[] }[] = [];
/** Each file field (`<module>.<entity>.<field>`) and what it takes, for the upload route. */
export const FILE_FIELDS: Record<string, { accept: readonly string[]; maxBytes: number }> = {};
/** The jobs each API's commit enqueues (`on:<api>` jobs), by queue name. */
export const JOBS_AFTER_API: Record<string, readonly string[]> = {
  "invoices.invoices.create": ["invoices_numberInvoice"],
  "invoices.estimates.create": ["invoices_numberEstimate"],
};
/** Each notification kind's message in the app's words, for emails written on the server. */
export const NOTIFICATION_MESSAGES: Record<string, string> = {
  ...{
    "invoices.drafted": "{{name}} started an invoice: {{title}}",
    "invoices.estimateAccepted": "{{name}} marked {{title}} accepted",
    "invoices.paid": "{{name}} applied a payment to {{title}}",
  },
  ...Object.fromEntries(
    (notificationKinds as readonly NotificationKindExtension[]).map((k) => [
      k.id,
      (copy as Readonly<Record<string, { text: string }>>)[k.message]!.text,
    ]),
  ),
};
/** Required person columns: a person named in one cannot be deleted until the row names someone else. */
export const PERSON_REQUIRED: readonly { table: string; column: string; scoped: boolean }[] = [];
export const JOBS: readonly { id: string; schedule: string; batchSize: number }[] = [
  { id: "invoices.numberInvoice", schedule: "on:invoices.invoices.create", batchSize: 5 },
  { id: "invoices.numberEstimate", schedule: "on:invoices.estimates.create", batchSize: 5 },
  { id: "invoices.nightly", schedule: "0 2 * * *", batchSize: 1 },
  { id: "reports.deliver", schedule: "0 * * * *", batchSize: 5 },
];
