import { z } from "zod";

// The list routes' search params. Every field has a default, so each route renders on a cold load with no query
// string, and the state survives a reload or a shared link.

export const INVOICE_FILTERS = ["all", "draft", "sent", "partial", "overdue", "paid"] as const;
export const ESTIMATE_FILTERS = [
  "all",
  "draft",
  "sent",
  "accepted",
  "declined",
  "converted",
] as const;

/** /invoices: one status or all, and the text searched in the number and title. */
export const invoicesSearch = z.object({
  status: z.enum(INVOICE_FILTERS).default("all"),
  q: z.string().max(80).default(""),
  /** The column the server sorts by; empty for newest first. */
  sort: z.enum(["", "dueAt", "total", "balance"]).default(""),
  dir: z.enum(["asc", "desc"]).default("asc"),
});
export type InvoicesSearch = z.infer<typeof invoicesSearch>;

/** /invoices/estimates: one status or all, and the text searched in the number and title. */
export const estimatesSearch = z.object({
  status: z.enum(ESTIMATE_FILTERS).default("all"),
  q: z.string().max(80).default(""),
  /** The column the server sorts by; empty for newest first. */
  sort: z.enum(["", "validUntil", "total"]).default(""),
  dir: z.enum(["asc", "desc"]).default("asc"),
});
export type EstimatesSearch = z.infer<typeof estimatesSearch>;

/** /invoices/clients and the other plain lists: the text searched. */
export const textSearch = z.object({ q: z.string().max(80).default("") });
export type TextSearch = z.infer<typeof textSearch>;
