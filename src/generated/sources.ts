// Generated from the app definition; regenerate instead of editing.

export type ListSourceId =
  | "invoices.invoices.all"
  | "invoices.estimates.all"
  | "accounting.customers.all"
  | "accounting.payments.all"
  | "reports.reports.all";
export type AggregateSourceId =
  | "invoices.invoices.billed"
  | "invoices.invoices.collected"
  | "invoices.invoices.outstanding"
  | "invoices.invoices.byStatus"
  | "invoices.invoices.count"
  | "invoices.invoices.overdue"
  | "invoices.invoices.awaiting"
  | "invoices.estimates.awaiting"
  | "accounting.customers.count"
  | "reports.reports.count"
  | "reports.schedules.active";
export type ActivitySourceId = never;
export type SourceId = ListSourceId | AggregateSourceId | ActivitySourceId;
/** The aggregate sources with a trend: a stat draws its change and sparkline from one. */
export type TrendSourceId =
  | "invoices.invoices.billed"
  | "invoices.invoices.collected"
  | "invoices.invoices.outstanding"
  | "invoices.invoices.count"
  | "invoices.invoices.overdue"
  | "invoices.invoices.awaiting"
  | "invoices.estimates.awaiting"
  | "accounting.customers.count"
  | "reports.reports.count";

/** Each list source's outputs and the display kind each reads as. */
export interface SourceOutputs {
  "invoices.invoices.all": {
    title: "text";
    number: "text";
    customer: "link";
    status: "status";
    total: "money";
    balance: "money";
    dueAt: "datetime";
    owner: "person";
  };
  "invoices.estimates.all": {
    title: "text";
    customer: "link";
    status: "status";
    total: "money";
    validUntil: "date";
  };
  "accounting.customers.all": Record<never, never>;
  "accounting.payments.all": Record<never, never>;
  "reports.reports.all": Record<never, never>;
}
/** Each list source's selectors besides `all`. */
export interface SourceSelectors {
  "invoices.invoices.all": "unpaid" | "overdue" | "dueSoon" | "drafts" | "mine";
  "invoices.estimates.all": "awaiting" | "expiring";
  "accounting.customers.all": never;
  "accounting.payments.all": never;
  "reports.reports.all": never;
}
/** Each list source's outputs a table may sort by. */
export interface SourceSortable {
  "invoices.invoices.all": "number" | "total" | "balance" | "dueAt";
  "invoices.estimates.all": "total" | "validUntil";
  "accounting.customers.all": never;
  "accounting.payments.all": never;
  "reports.reports.all": never;
}
/** Each list source's row action APIs. */
export interface SourceRowActions {
  "invoices.invoices.all": never;
  "invoices.estimates.all": never;
  "accounting.customers.all": never;
  "accounting.payments.all": never;
  "reports.reports.all": never;
}
/** The status output a list source's board move sets. */
export interface SourceMoves {
  "invoices.invoices.all": never;
  "invoices.estimates.all": never;
  "accounting.customers.all": never;
  "accounting.payments.all": never;
  "reports.reports.all": never;
}
/** The detail routes that open each list source's records. */
export interface SourceDetailRoutes {
  "invoices.invoices.all": "invoices.invoice";
  "invoices.estimates.all": "invoices.estimate";
  "accounting.customers.all": "invoices.client";
  "accounting.payments.all": never;
  "reports.reports.all": "reports.report" | "reports.edit";
}
/** Each aggregate source's outputs. */
export interface AggregateOutputs {
  "invoices.invoices.billed": "value" | "change" | "series";
  "invoices.invoices.collected": "value" | "change" | "series";
  "invoices.invoices.outstanding": "value" | "change" | "series";
  "invoices.invoices.byStatus": "value" | "breakdown";
  "invoices.invoices.count": "value" | "change" | "series";
  "invoices.invoices.overdue": "value" | "change" | "series";
  "invoices.invoices.awaiting": "value" | "change" | "series";
  "invoices.estimates.awaiting": "value" | "change" | "series";
  "accounting.customers.count": "value" | "change" | "series";
  "reports.reports.count": "value" | "change" | "series";
  "reports.schedules.active": "value";
}
