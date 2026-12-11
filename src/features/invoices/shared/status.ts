import { bucketOf, daysPastDue, type Bucket } from "../../../domains/accounting/shared/aging";

// Where an invoice stands follows from its figures and the clock, never from what a client sends: the server
// recomputes it after every write and every night.

export type InvoiceStatus = "draft" | "sent" | "partial" | "overdue" | "paid";

export interface InvoiceFigures {
  /** Whether the invoice has been sent; until then it is a draft and owes nothing. */
  sent: boolean;
  total: number;
  /** Payments applied to it. */
  paid: number;
  /** Credit notes applied to it. */
  credited: number;
  dueAt: string | null;
}

/** What the customer still owes: nothing on a draft, never below zero. */
export const balanceOf = (f: InvoiceFigures): number =>
  f.sent ? Math.max(0, f.total - f.paid - f.credited) : 0;

export function statusOf(f: InvoiceFigures, now: Date): InvoiceStatus {
  if (!f.sent) return "draft";
  if (balanceOf(f) === 0) return "paid";
  if (f.dueAt && daysPastDue(f.dueAt, now) > 0) return "overdue";
  return f.paid + f.credited > 0 ? "partial" : "sent";
}

/** The aging bucket of what is still owed; a draft or a settled invoice counts as not due. */
export const agingOf = (f: InvoiceFigures, now: Date): Bucket =>
  balanceOf(f) > 0 && f.dueAt ? bucketOf(daysPastDue(f.dueAt, now)) : "notDue";

const DAY = 86_400_000;

/** The due instant: the issue day plus the customer's terms, at the end of that UTC day. */
export function dueDateFor(issuedAt: string, termsDays: number): string {
  const day = Math.floor(Date.parse(issuedAt) / DAY) + termsDays;
  return new Date(day * DAY + DAY - 1000).toISOString();
}
