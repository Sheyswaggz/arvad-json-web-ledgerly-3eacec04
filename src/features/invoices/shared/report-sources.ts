import { defineReportSources } from "../../../domains/reports/shared/source";

// The invoices module's report sources: invoices (billed, collected and still owed, by status, aging and dates) and
// estimates (quoted value by status and when they were sent). Amounts are stored in the minor units of each
// document's own currency; a report counts the documents in the workspace's default currency.

/** Money in minor units of the document's currency, counted in the workspace's default currency. */
const MONEY = {
  minorDigits: "currency",
  currency: { column: "currency", setting: "invoices.currency" },
} as const;

export const reportSources = defineReportSources([
  {
    id: "invoices.invoices",
    label: "invoices.report.invoices",
    description: "invoices.report.invoicesLead",
    module: "invoices.nav.invoices",
    table: "invoicesInvoice",
    owner: "workspace",
    permission: "accounting.read",
    measures: [
      {
        id: "total",
        label: "invoices.report.measure.total",
        op: "sum",
        column: "total",
        format: "money",
        ...MONEY,
      },
      {
        id: "paid",
        label: "invoices.report.measure.paid",
        op: "sum",
        column: "paid",
        format: "money",
        ...MONEY,
      },
      {
        id: "balance",
        label: "invoices.report.measure.balance",
        op: "sum",
        column: "balance",
        format: "money",
        ...MONEY,
      },
      { id: "count", label: "invoices.report.measure.invoices", op: "count" },
      {
        id: "daysToPay",
        label: "invoices.report.measure.daysToPay",
        op: "span",
        from: "issuedAt",
        to: "paidAt",
        format: "days",
      },
    ],
    dimensions: [
      {
        id: "status",
        label: "invoices.report.dim.status",
        kind: "enum",
        column: "status",
        values: {
          draft: "invoices.invoice.status.draft",
          sent: "invoices.invoice.status.sent",
          partial: "invoices.invoice.status.partial",
          overdue: "invoices.invoice.status.overdue",
          paid: "invoices.invoice.status.paid",
        },
      },
      {
        id: "aging",
        label: "invoices.report.dim.aging",
        kind: "enum",
        column: "aging",
        values: {
          notDue: "invoices.invoice.aging.notDue",
          d1to30: "invoices.invoice.aging.d1to30",
          d31to60: "invoices.invoice.aging.d31to60",
          d61to90: "invoices.invoice.aging.d61to90",
          d90plus: "invoices.invoice.aging.d90plus",
        },
      },
      { id: "owner", label: "invoices.report.dim.owner", kind: "person", column: "owner" },
      { id: "issued", label: "invoices.report.dim.issued", kind: "date", column: "issuedAt" },
      { id: "paidOn", label: "invoices.report.dim.paidOn", kind: "date", column: "paidAt" },
      { id: "due", label: "invoices.report.dim.due", kind: "date", column: "dueAt" },
    ],
    templates: [
      {
        id: "revenueByMonth",
        name: "invoices.report.revenueByMonth",
        description: "invoices.report.revenueByMonthLead",
        measure: "total",
        groupBy: "paidOn",
        bucket: "month",
        chart: "line",
        filters: ["status:paid"],
      },
      {
        id: "receivablesAging",
        name: "invoices.report.receivablesAging",
        description: "invoices.report.receivablesAgingLead",
        measure: "balance",
        groupBy: "aging",
        chart: "bar",
        filters: ["status:sent", "status:partial", "status:overdue"],
      },
      {
        id: "billedByMonth",
        name: "invoices.report.billedByMonth",
        description: "invoices.report.billedByMonthLead",
        measure: "total",
        groupBy: "issued",
        bucket: "month",
        splitBy: "status",
        chart: "bar",
      },
    ],
  },
  {
    id: "invoices.estimates",
    label: "invoices.report.estimates",
    description: "invoices.report.estimatesLead",
    module: "invoices.nav.invoices",
    table: "invoicesEstimate",
    owner: "workspace",
    permission: "accounting.read",
    measures: [
      { id: "count", label: "invoices.report.measure.estimates", op: "count" },
      {
        id: "total",
        label: "invoices.report.measure.quoted",
        op: "sum",
        column: "total",
        format: "money",
        ...MONEY,
      },
    ],
    dimensions: [
      {
        id: "status",
        label: "invoices.report.dim.status",
        kind: "enum",
        column: "status",
        values: {
          draft: "invoices.estimate.status.draft",
          sent: "invoices.estimate.status.sent",
          accepted: "invoices.estimate.status.accepted",
          declined: "invoices.estimate.status.declined",
          converted: "invoices.estimate.status.converted",
        },
      },
      { id: "owner", label: "invoices.report.dim.owner", kind: "person", column: "owner" },
      { id: "issued", label: "invoices.report.dim.sent", kind: "date", column: "issuedAt" },
    ],
    templates: [
      {
        id: "byStatus",
        name: "invoices.report.estimatesByStatus",
        description: "invoices.report.estimatesByStatusLead",
        measure: "total",
        groupBy: "status",
        chart: "bar",
      },
    ],
  },
]);
