import { allocate, multiply, percentOf, sumMinor } from "./money";

// The money of a sales document (an invoice, an estimate, a credit note): each line's amount, its own discount
// and its tax, then the document's discount spread over the lines by their amounts, then tax per line on what is
// left. Prices exclude tax. Every step rounds once, so the document's figures always add up.

/** One line as the server prices it. */
export interface PricedLineInput {
  /** Up to two decimals. */
  quantity: number;
  /** Minor units per unit. */
  unitPrice: number;
  /** The line's own discount, in basis points of its amount. */
  discountBps: number;
  /** The line's tax rate, in basis points; 0 for an untaxed line. */
  taxBps: number;
  /** False for a charge the document's discount must not reduce (a late fee); true when absent. */
  discountable?: boolean;
}

/** A discount on the whole document. */
export type DocumentDiscount =
  | { kind: "none" }
  /** A share of the lines after their own discounts, in basis points. */
  | { kind: "percent"; value: number }
  /** A fixed amount in minor units, never more than the lines are worth. */
  | { kind: "amount"; value: number };

export interface PricedLine {
  /** Quantity times unit price. */
  gross: number;
  /** The line's own discount. */
  discount: number;
  /** Gross less the line's own discount: what the line shows. */
  amount: number;
  /** The line's share of the document's discount. */
  share: number;
  /** Tax on the amount less the share. */
  tax: number;
}

export interface DocumentTotals {
  lines: PricedLine[];
  /** The lines' gross amounts. */
  subtotal: number;
  /** Line discounts and the document's discount together. */
  discount: number;
  tax: number;
  /** subtotal − discount + tax. */
  total: number;
}

/** The document's figures from its lines and its discount. */
export function documentTotals(
  lines: readonly PricedLineInput[],
  discount: DocumentDiscount,
): DocumentTotals {
  const gross = lines.map((l) => multiply(l.unitPrice, l.quantity));
  const own = lines.map((l, i) => percentOf(gross[i]!, clampBps(l.discountBps)));
  const amounts = gross.map((g, i) => g - own[i]!);
  const base = amounts.map((a, i) => (lines[i]!.discountable === false ? 0 : a));
  const net = sumMinor(base);
  const documentDiscount =
    discount.kind === "percent"
      ? percentOf(net, clampBps(discount.value))
      : discount.kind === "amount"
        ? Math.min(Math.max(0, discount.value), net)
        : 0;
  const shares = allocate(documentDiscount, base);
  const priced = lines.map((l, i) => {
    const taxable = amounts[i]! - shares[i]!;
    return {
      gross: gross[i]!,
      discount: own[i]!,
      amount: amounts[i]!,
      share: shares[i]!,
      tax: percentOf(taxable, Math.max(0, l.taxBps)),
    };
  });
  const subtotal = sumMinor(gross);
  const allDiscounts = sumMinor(own) + documentDiscount;
  const tax = sumMinor(priced.map((p) => p.tax));
  return {
    lines: priced,
    subtotal,
    discount: allDiscounts,
    tax,
    total: subtotal - allDiscounts + tax,
  };
}

const clampBps = (bps: number) => Math.min(10_000, Math.max(0, bps));

/** Tax grouped by rate, highest rate first: what a document's tax summary lists. */
export function taxBreakdown(
  lines: readonly { taxBps: number; taxable: number; tax: number }[],
): { taxBps: number; taxable: number; tax: number }[] {
  const by = new Map<number, { taxable: number; tax: number }>();
  for (const l of lines) {
    if (l.taxBps <= 0) continue;
    const b = by.get(l.taxBps) ?? { taxable: 0, tax: 0 };
    b.taxable += l.taxable;
    b.tax += l.tax;
    by.set(l.taxBps, b);
  }
  return [...by.entries()].sort((a, b) => b[0] - a[0]).map(([taxBps, v]) => ({ taxBps, ...v }));
}
