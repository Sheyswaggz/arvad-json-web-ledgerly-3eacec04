// The saved reports the invoices module seeds into the reports domain for the demo, over its own report sources.
// The manifest turns each into a domain fixture row; the tests resolve each against the sources.

/** One saved report's choices; the rest of the row takes the builder's defaults. */
export interface SavedReport {
  ref: string;
  name: string;
  description: string | null;
  source: string;
  measure: string;
  groupBy: string;
  bucket?: "day" | "week" | "month" | "quarter" | "year";
  splitBy?: string;
  filters?: readonly string[];
  range?:
    "all" | "last7" | "last30" | "last90" | "last365" | "thisMonth" | "thisQuarter" | "thisYear";
  rangeOn?: string;
  chart?: "bar" | "line" | "table";
  sort?: "natural" | "valueDesc" | "valueAsc";
  pinned?: boolean;
}

export const invoicesSavedReports: readonly SavedReport[] = [
  {
    ref: "aging",
    name: "Receivables aging",
    description: "What clients still owe, by how late it is.",
    source: "invoices.invoices",
    measure: "balance",
    groupBy: "aging",
    filters: ["status:sent", "status:partial", "status:overdue"],
    pinned: true,
  },
  {
    ref: "revenue",
    name: "Revenue by month",
    description: "Invoices paid in full, by the month they were settled.",
    source: "invoices.invoices",
    measure: "total",
    groupBy: "paidOn",
    chart: "line",
    filters: ["status:paid"],
  },
  {
    ref: "billed",
    name: "Billed per month by status",
    description: null,
    source: "invoices.invoices",
    measure: "total",
    groupBy: "issued",
    splitBy: "status",
    range: "last365",
    rangeOn: "issued",
  },
  {
    ref: "speed",
    name: "Days to get paid",
    description: "How long paid invoices took, by who prepared them.",
    source: "invoices.invoices",
    measure: "daysToPay",
    groupBy: "owner",
    chart: "table",
    filters: ["status:paid"],
  },
  {
    ref: "quotes",
    name: "Estimates by status",
    description: "Quoted value waiting, accepted and declined.",
    source: "invoices.estimates",
    measure: "total",
    groupBy: "status",
    sort: "valueDesc",
  },
];
