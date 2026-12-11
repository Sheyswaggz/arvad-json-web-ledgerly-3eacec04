import { ACCOUNTS, type Account } from "./accounts";
import { allocate } from "./money";

// A double-entry ledger over a fixed chart of accounts. Every business event becomes one journal entry whose
// debits equal its credits; the builders here are the only place an event's postings are decided, so the server
// and the demo seed post the same lines for the same event.

export { ACCOUNTS, type Account };

/** Whether the account's balance grows with debits (assets, contra-revenue) or with credits (revenue, liabilities). */
export const NORMAL_SIDE: Record<Account, "debit" | "credit"> = {
  receivables: "debit",
  cash: "debit",
  discounts: "debit",
  revenue: "credit",
  salesTax: "credit",
  lateFees: "credit",
};

export interface PostingLine {
  account: Account;
  /** Minor units, never negative; one of debit and credit is zero. */
  debit: number;
  credit: number;
}

const dr = (account: Account, amount: number): PostingLine => ({
  account,
  debit: amount,
  credit: 0,
});
const cr = (account: Account, amount: number): PostingLine => ({
  account,
  debit: 0,
  credit: amount,
});

/** Drops zero lines; a negative amount moves to the other side, so every line holds a positive figure. */
export function normalise(lines: readonly PostingLine[]): PostingLine[] {
  return lines
    .map((l) => {
      const net = l.debit - l.credit;
      return net >= 0 ? dr(l.account, net) : cr(l.account, -net);
    })
    .filter((l) => l.debit > 0 || l.credit > 0);
}

/** Whether an entry's debits equal its credits and every line is a whole, non-negative amount on one side. */
export function isBalanced(lines: readonly PostingLine[]): boolean {
  let debit = 0;
  let credit = 0;
  for (const l of lines) {
    if (!Number.isInteger(l.debit) || !Number.isInteger(l.credit) || l.debit < 0 || l.credit < 0)
      return false;
    if (l.debit > 0 && l.credit > 0) return false;
    debit += l.debit;
    credit += l.credit;
  }
  return debit === credit && lines.length > 0;
}

/** An invoice sent: the customer owes the total; revenue at the gross, discounts against it, tax held for the authority. */
export const invoiceIssued = (t: {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
}): PostingLine[] =>
  normalise([
    dr("receivables", t.total),
    dr("discounts", t.discount),
    cr("revenue", t.subtotal),
    cr("salesTax", t.tax),
  ]);

/** Money received and applied to what a customer owes. */
export const paymentApplied = (amount: number): PostingLine[] =>
  normalise([dr("cash", amount), cr("receivables", amount)]);

/** A late fee charged on an overdue invoice. */
export const lateFeeCharged = (amount: number): PostingLine[] =>
  normalise([dr("receivables", amount), cr("lateFees", amount)]);

/**
 * A credit note issued against an invoice, tax included: revenue and tax reversed in the invoice's own proportion,
 * the part the invoice still owed taken off receivables, and the rest paid back.
 */
export function creditIssued(c: {
  amount: number;
  applied: number;
  refunded: number;
  invoiceTax: number;
  invoiceTotal: number;
}): PostingLine[] {
  if (c.applied + c.refunded !== c.amount)
    throw new RangeError("a credit is applied or refunded in full");
  const [tax] =
    c.invoiceTotal > 0 ? allocate(c.amount, [c.invoiceTax, c.invoiceTotal - c.invoiceTax]) : [0];
  return normalise([
    dr("revenue", c.amount - (tax ?? 0)),
    dr("salesTax", tax ?? 0),
    cr("receivables", c.applied),
    cr("cash", c.refunded),
  ]);
}

export interface AccountBalance {
  account: Account;
  debit: number;
  credit: number;
  /** On the account's normal side: positive when it holds what it should. */
  balance: number;
}

/** Each account's debits, credits and balance, in chart order, and whether the books balance. */
export function trialBalance(lines: readonly PostingLine[]): {
  accounts: AccountBalance[];
  debit: number;
  credit: number;
  balanced: boolean;
} {
  const accounts = ACCOUNTS.map((account) => {
    const own = lines.filter((l) => l.account === account);
    const debit = own.reduce((s, l) => s + l.debit, 0);
    const credit = own.reduce((s, l) => s + l.credit, 0);
    return {
      account,
      debit,
      credit,
      balance: NORMAL_SIDE[account] === "debit" ? debit - credit : credit - debit,
    };
  });
  const debit = accounts.reduce((s, a) => s + a.debit, 0);
  const credit = accounts.reduce((s, a) => s + a.credit, 0);
  return { accounts, debit, credit, balanced: debit === credit };
}
