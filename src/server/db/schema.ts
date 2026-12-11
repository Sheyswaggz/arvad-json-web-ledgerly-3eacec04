// Generated from the app definition; regenerate instead of editing.
import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

export const shellWorkspace = pgTable("shell_workspace", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});

export const shellMember = pgTable(
  "shell_member",
  {
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.userId] }),
    index("shell_member_user_idx").on(t.userId),
  ],
);

export const shellPreference = pgTable(
  "shell_preference",
  {
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    key: text("key").notNull(),
    value: jsonb("value").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.userId, t.key] })],
);

export const shellPushEvent = pgTable(
  "shell_push_event",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    channel: text("channel").notNull(),
    topic: text("topic").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("shell_push_event_channel_idx").on(t.channel, t.id)],
);

export const shellOutbox = pgTable(
  "shell_outbox",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id"),
    adapter: text("adapter").notNull(),
    kind: text("kind").notNull(),
    recipient: text("recipient"),
    payload: jsonb("payload").notNull(),
    redacted: boolean("redacted").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
  },
  (t) => [index("shell_outbox_created_idx").on(t.createdAt)],
);

export const shellFile = pgTable(
  "shell_file",
  {
    key: text("key").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type").notNull(),
    size: integer("size").notNull(),
    width: integer("width"),
    height: integer("height"),
    permission: text("permission"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("shell_file_workspace_idx").on(t.workspaceId)],
);

export const shellNotification = pgTable(
  "shell_notification",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    params: jsonb("params").notNull(),
    target: text("target"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("shell_notification_user_idx").on(t.workspaceId, t.userId, t.createdAt)],
);

export const invoicesItem = pgTable(
  "invoices_item",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    unitPrice: integer("unit_price").notNull(),
    unit: text("unit").notNull(),
    taxRateId: text("tax_rate_id"),
    archived: boolean("archived").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("invoices_item_owner_idx").on(t.workspaceId, t.createdAt),
    unique("invoices_item_workspace_id_key").on(t.workspaceId, t.id),
    check(
      "invoices_item_unit_check",
      sql`${t.unit} in ('each', 'hour', 'day', 'month', 'project')`,
    ),
    foreignKey({
      name: "invoices_item_tax_rate_id_fk",
      columns: [t.workspaceId, t.taxRateId],
      foreignColumns: [accountingTaxRate.workspaceId, accountingTaxRate.id],
    }).onDelete("restrict"),
  ],
);

export const invoicesInvoice = pgTable(
  "invoices_invoice",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    number: text("number"),
    title: text("title").notNull(),
    customerId: text("customer_id").notNull(),
    owner: text("owner").references(() => user.id, { onDelete: "set null" }),
    currency: text("currency").notNull(),
    status: text("status").notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }),
    dueAt: timestamp("due_at", { withTimezone: true }),
    discountKind: text("discount_kind").notNull(),
    discountValue: integer("discount_value").notNull(),
    subtotal: integer("subtotal").notNull(),
    discountTotal: integer("discount_total").notNull(),
    taxTotal: integer("tax_total").notNull(),
    total: integer("total").notNull(),
    paid: integer("paid").notNull(),
    credited: integer("credited").notNull(),
    balance: integer("balance").notNull(),
    aging: text("aging").notNull(),
    notes: text("notes"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    reminders: integer("reminders").notNull(),
    lateFee: boolean("late_fee").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("invoices_invoice_owner_idx").on(t.workspaceId, t.createdAt),
    index("invoices_invoice_status_idx").on(t.workspaceId, t.status),
    index("invoices_invoice_customer_id_idx").on(t.workspaceId, t.customerId),
    unique("invoices_invoice_workspace_id_key").on(t.workspaceId, t.id),
    check(
      "invoices_invoice_status_check",
      sql`${t.status} in ('draft', 'sent', 'partial', 'overdue', 'paid')`,
    ),
    check(
      "invoices_invoice_discount_kind_check",
      sql`${t.discountKind} in ('none', 'percent', 'amount')`,
    ),
    check(
      "invoices_invoice_aging_check",
      sql`${t.aging} in ('notDue', 'd1to30', 'd31to60', 'd61to90', 'd90plus')`,
    ),
    foreignKey({
      name: "invoices_invoice_customer_id_fk",
      columns: [t.workspaceId, t.customerId],
      foreignColumns: [accountingCustomer.workspaceId, accountingCustomer.id],
    }).onDelete("restrict"),
  ],
);

export const invoicesEstimate = pgTable(
  "invoices_estimate",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    number: text("number"),
    title: text("title").notNull(),
    customerId: text("customer_id").notNull(),
    owner: text("owner").references(() => user.id, { onDelete: "set null" }),
    currency: text("currency").notNull(),
    status: text("status").notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    discountKind: text("discount_kind").notNull(),
    discountValue: integer("discount_value").notNull(),
    subtotal: integer("subtotal").notNull(),
    discountTotal: integer("discount_total").notNull(),
    taxTotal: integer("tax_total").notNull(),
    total: integer("total").notNull(),
    invoiceId: text("invoice_id"),
    notes: text("notes"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("invoices_estimate_owner_idx").on(t.workspaceId, t.createdAt),
    index("invoices_estimate_status_idx").on(t.workspaceId, t.status),
    unique("invoices_estimate_workspace_id_key").on(t.workspaceId, t.id),
    check(
      "invoices_estimate_status_check",
      sql`${t.status} in ('draft', 'sent', 'accepted', 'declined', 'converted')`,
    ),
    check(
      "invoices_estimate_discount_kind_check",
      sql`${t.discountKind} in ('none', 'percent', 'amount')`,
    ),
    foreignKey({
      name: "invoices_estimate_customer_id_fk",
      columns: [t.workspaceId, t.customerId],
      foreignColumns: [accountingCustomer.workspaceId, accountingCustomer.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "invoices_estimate_invoice_id_fk",
      columns: [t.workspaceId, t.invoiceId],
      foreignColumns: [invoicesInvoice.workspaceId, invoicesInvoice.id],
    }).onDelete("restrict"),
  ],
);

export const invoicesLine = pgTable(
  "invoices_line",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    invoiceId: text("invoice_id"),
    estimateId: text("estimate_id"),
    itemId: text("item_id"),
    kind: text("kind").notNull(),
    description: text("description"),
    quantity: numeric("quantity", { precision: 14, scale: 2, mode: "number" }).notNull(),
    unitPrice: integer("unit_price").notNull(),
    discountBps: integer("discount_bps").notNull(),
    taxRateId: text("tax_rate_id"),
    taxBps: integer("tax_bps").notNull(),
    amount: integer("amount").notNull(),
    tax: integer("tax").notNull(),
    position: integer("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("invoices_line_owner_idx").on(t.workspaceId, t.createdAt),
    index("invoices_line_invoice_id_idx").on(t.workspaceId, t.invoiceId),
    index("invoices_line_estimate_id_idx").on(t.workspaceId, t.estimateId),
    unique("invoices_line_workspace_id_key").on(t.workspaceId, t.id),
    check("invoices_line_kind_check", sql`${t.kind} in ('item', 'lateFee')`),
    foreignKey({
      name: "invoices_line_invoice_id_fk",
      columns: [t.workspaceId, t.invoiceId],
      foreignColumns: [invoicesInvoice.workspaceId, invoicesInvoice.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "invoices_line_estimate_id_fk",
      columns: [t.workspaceId, t.estimateId],
      foreignColumns: [invoicesEstimate.workspaceId, invoicesEstimate.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "invoices_line_item_id_fk",
      columns: [t.workspaceId, t.itemId],
      foreignColumns: [invoicesItem.workspaceId, invoicesItem.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "invoices_line_tax_rate_id_fk",
      columns: [t.workspaceId, t.taxRateId],
      foreignColumns: [accountingTaxRate.workspaceId, accountingTaxRate.id],
    }).onDelete("restrict"),
  ],
);

export const invoicesAllocation = pgTable(
  "invoices_allocation",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    invoiceId: text("invoice_id").notNull(),
    paymentId: text("payment_id").notNull(),
    amount: integer("amount").notNull(),
    appliedAt: timestamp("applied_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("invoices_allocation_owner_idx").on(t.workspaceId, t.createdAt),
    index("invoices_allocation_invoice_id_idx").on(t.workspaceId, t.invoiceId),
    index("invoices_allocation_payment_id_idx").on(t.workspaceId, t.paymentId),
    unique("invoices_allocation_workspace_id_key").on(t.workspaceId, t.id),
    foreignKey({
      name: "invoices_allocation_invoice_id_fk",
      columns: [t.workspaceId, t.invoiceId],
      foreignColumns: [invoicesInvoice.workspaceId, invoicesInvoice.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "invoices_allocation_payment_id_fk",
      columns: [t.workspaceId, t.paymentId],
      foreignColumns: [accountingPayment.workspaceId, accountingPayment.id],
    }).onDelete("restrict"),
  ],
);

export const accountingTaxRate = pgTable(
  "accounting_tax_rate",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    rate: integer("rate").notNull(),
    region: text("region"),
    archived: boolean("archived").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("accounting_tax_rate_owner_idx").on(t.workspaceId, t.createdAt),
    unique("accounting_tax_rate_workspace_id_key").on(t.workspaceId, t.id),
  ],
);

export const accountingCustomer = pgTable(
  "accounting_customer",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    contact: text("contact"),
    phone: text("phone"),
    address: text("address"),
    taxNumber: text("tax_number"),
    currency: text("currency").notNull(),
    terms: integer("terms").notNull(),
    taxRateId: text("tax_rate_id"),
    notes: text("notes"),
    archived: boolean("archived").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("accounting_customer_owner_idx").on(t.workspaceId, t.createdAt),
    index("accounting_customer_archived_idx").on(t.workspaceId, t.archived),
    unique("accounting_customer_workspace_id_key").on(t.workspaceId, t.id),
    foreignKey({
      name: "accounting_customer_tax_rate_id_fk",
      columns: [t.workspaceId, t.taxRateId],
      foreignColumns: [accountingTaxRate.workspaceId, accountingTaxRate.id],
    }).onDelete("restrict"),
  ],
);

export const accountingPayment = pgTable(
  "accounting_payment",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    customerId: text("customer_id").notNull(),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull(),
    method: text("method").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
    reference: text("reference"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("accounting_payment_owner_idx").on(t.workspaceId, t.createdAt),
    index("accounting_payment_customer_id_idx").on(t.workspaceId, t.customerId),
    unique("accounting_payment_workspace_id_key").on(t.workspaceId, t.id),
    check(
      "accounting_payment_method_check",
      sql`${t.method} in ('bankTransfer', 'card', 'cash', 'check', 'other')`,
    ),
    foreignKey({
      name: "accounting_payment_customer_id_fk",
      columns: [t.workspaceId, t.customerId],
      foreignColumns: [accountingCustomer.workspaceId, accountingCustomer.id],
    }).onDelete("restrict"),
  ],
);

export const accountingPosting = pgTable(
  "accounting_posting",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    entry: text("entry").notNull(),
    account: text("account").notNull(),
    debit: integer("debit").notNull(),
    credit: integer("credit").notNull(),
    currency: text("currency").notNull(),
    memo: text("memo").notNull(),
    document: text("document").notNull(),
    customerId: text("customer_id"),
    postedAt: timestamp("posted_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("accounting_posting_owner_idx").on(t.workspaceId, t.createdAt),
    index("accounting_posting_entry_idx").on(t.workspaceId, t.entry),
    index("accounting_posting_account_idx").on(t.workspaceId, t.account),
    unique("accounting_posting_workspace_id_key").on(t.workspaceId, t.id),
    check(
      "accounting_posting_account_check",
      sql`${t.account} in ('receivables', 'revenue', 'discounts', 'salesTax', 'lateFees', 'cash')`,
    ),
    foreignKey({
      name: "accounting_posting_customer_id_fk",
      columns: [t.workspaceId, t.customerId],
      foreignColumns: [accountingCustomer.workspaceId, accountingCustomer.id],
    }).onDelete("restrict"),
  ],
);

export const reportsReport = pgTable(
  "reports_report",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    source: text("source").notNull(),
    measure: text("measure").notNull(),
    groupBy: text("group_by").notNull(),
    bucket: text("bucket").notNull(),
    splitBy: text("split_by"),
    filters: jsonb("filters").notNull(),
    range: text("range").notNull(),
    rangeOn: text("range_on"),
    chart: text("chart").notNull(),
    sort: text("sort").notNull(),
    pinned: boolean("pinned").notNull(),
    author: text("author").references(() => user.id, { onDelete: "set null" }),
    result: text("result"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("reports_report_owner_idx").on(t.workspaceId, t.createdAt),
    index("reports_report_source_idx").on(t.workspaceId, t.source),
    unique("reports_report_workspace_id_key").on(t.workspaceId, t.id),
    check(
      "reports_report_bucket_check",
      sql`${t.bucket} in ('day', 'week', 'month', 'quarter', 'year')`,
    ),
    check(
      "reports_report_range_check",
      sql`${t.range} in ('all', 'last7', 'last30', 'last90', 'last365', 'thisMonth', 'thisQuarter', 'thisYear')`,
    ),
    check("reports_report_chart_check", sql`${t.chart} in ('bar', 'line', 'table')`),
    check("reports_report_sort_check", sql`${t.sort} in ('natural', 'valueDesc', 'valueAsc')`),
  ],
);

export const reportsSchedule = pgTable(
  "reports_schedule",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    reportId: text("report_id").notNull(),
    frequency: text("frequency").notNull(),
    weekday: integer("weekday").notNull(),
    monthDay: integer("month_day").notNull(),
    hour: integer("hour").notNull(),
    recipients: jsonb("recipients").notNull(),
    status: text("status").notNull(),
    lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("reports_schedule_owner_idx").on(t.workspaceId, t.createdAt),
    index("reports_schedule_report_id_idx").on(t.workspaceId, t.reportId),
    index("reports_schedule_status_idx").on(t.workspaceId, t.status),
    unique("reports_schedule_workspace_id_key").on(t.workspaceId, t.id),
    check(
      "reports_schedule_frequency_check",
      sql`${t.frequency} in ('daily', 'weekly', 'monthly')`,
    ),
    check("reports_schedule_status_check", sql`${t.status} in ('active', 'paused')`),
    foreignKey({
      name: "reports_schedule_report_id_fk",
      columns: [t.workspaceId, t.reportId],
      foreignColumns: [reportsReport.workspaceId, reportsReport.id],
    }).onDelete("restrict"),
  ],
);

export const shellHookEvent = pgTable(
  "shell_hook_event",
  {
    hookId: text("hook_id").notNull(),
    eventId: text("event_id").notNull(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => shellWorkspace.id, { onDelete: "cascade" }),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.hookId, t.eventId] }),
    index("shell_hook_event_workspace_idx").on(t.workspaceId, t.receivedAt),
  ],
);

export const authSchema = { user, session, account, verification };
