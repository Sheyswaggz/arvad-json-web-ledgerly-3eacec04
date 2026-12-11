import type { z } from "zod";
import { ORPCError } from "../../../shell/api/server";
import * as s from "../../../generated/schemas/invoices";

/** A table row as the API returns it: ref columns under their field names, instants as ISO text, no owner columns. */
export function apiShape(
  record: Record<string, unknown>,
  refs: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (key === "workspaceId" || key === "userId") continue;
    const field = refs.find((r) => `${r}Id` === key) ?? key;
    out[field] = value instanceof Date ? value.toISOString() : value;
  }
  return out;
}

/** The invoice as its Row schema reads it; a mismatch is a server defect, caught before it leaves. */
export const invoiceRow = (record: Record<string, unknown>) =>
  s.invoiceRow.parse(apiShape(record, ["customer"]));
export const estimateRow = (record: Record<string, unknown>) =>
  s.estimateRow.parse(apiShape(record, ["customer", "invoice"]));
export const lineRow = (record: Record<string, unknown>) =>
  s.lineRow.parse(apiShape(record, ["invoice", "estimate", "item", "taxRate"]));

export type InvoiceUpdate = z.output<typeof s.invoiceUpdate>;
export type EstimateUpdate = z.output<typeof s.estimateUpdate>;
export type LineUpdate = z.output<typeof s.lineUpdate>;

/** A refusal the screen explains: the document is not in a state that allows the change. */
export const conflict = (reason: string) => new ORPCError("CONFLICT", { message: reason });
