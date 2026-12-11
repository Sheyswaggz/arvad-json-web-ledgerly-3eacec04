import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { postEntry } from "../../../domains/accounting/server/post";
import { invoiceIssued, paymentApplied } from "../../../domains/accounting/shared/ledger";
import { documentTotals, type DocumentDiscount } from "../../../domains/accounting/shared/totals";
import { MODULE_CONFIG, tables, type RuntimeContext, type Tx } from "../../../shell/api/server";
import { nextNumber } from "../shared/numbering";
import { agingOf, balanceOf, dueDateFor, statusOf } from "../shared/status";
import { conflict } from "./rows";

// The server's side of every document: repricing from the lines, the figures and status an invoice owes, the
// numbers, and the journal entries a sent invoice and an applied payment post. Each function runs inside the
// caller's transaction, scoped to the caller's workspace.

export type DocumentKind = "invoice" | "estimate";
const settings = MODULE_CONFIG.invoices;
export const PREFIX = {
  invoice: settings.invoicePrefix,
  estimate: settings.estimatePrefix,
  creditNote: settings.creditPrefix,
};
export const FIRST_NUMBER = settings.firstNumber;

const invoices = tables.invoicesInvoice;
const estimates = tables.invoicesEstimate;
const lines = tables.invoicesLine;

const discountOf = (kind: string, value: number): DocumentDiscount =>
  kind === "percent"
    ? { kind: "percent", value }
    : kind === "amount"
      ? { kind: "amount", value }
      : { kind: "none" };

export async function invoiceIn(rt: RuntimeContext, tx: Tx, id: string) {
  const [row] = await tx
    .select()
    .from(invoices)
    .where(and(eq(invoices.workspaceId, rt.workspaceId), eq(invoices.id, id)))
    .limit(1);
  if (!row) throw conflict("not-found");
  return row;
}

export async function estimateIn(rt: RuntimeContext, tx: Tx, id: string) {
  const [row] = await tx
    .select()
    .from(estimates)
    .where(and(eq(estimates.workspaceId, rt.workspaceId), eq(estimates.id, id)))
    .limit(1);
  if (!row) throw conflict("not-found");
  return row;
}

export async function customerIn(rt: RuntimeContext, tx: Tx, id: string) {
  const c = tables.accountingCustomer;
  const [row] = await tx
    .select()
    .from(c)
    .where(and(eq(c.workspaceId, rt.workspaceId), eq(c.id, id)))
    .limit(1);
  if (!row) throw conflict("unknown-customer");
  return row;
}

/** A tax rate of the workspace, or a refusal. */
export async function taxRateIn(rt: RuntimeContext, tx: Tx, id: string) {
  const t = tables.accountingTaxRate;
  const [row] = await tx
    .select()
    .from(t)
    .where(and(eq(t.workspaceId, rt.workspaceId), eq(t.id, id)))
    .limit(1);
  if (!row) throw conflict("unknown-tax-rate");
  return row;
}

const ownerColumn = (kind: DocumentKind) =>
  kind === "invoice" ? lines.invoiceId : lines.estimateId;

/** The document's lines in their order. */
export const linesOf = (rt: RuntimeContext, tx: Tx, kind: DocumentKind, id: string) =>
  tx
    .select()
    .from(lines)
    .where(and(eq(lines.workspaceId, rt.workspaceId), eq(ownerColumn(kind), id)))
    .orderBy(asc(lines.position), asc(lines.id));

/**
 * Prices the document again from its lines: each line's rate from its tax rate as it stands, its amount and tax,
 * then the document's subtotal, discounts, tax and total. An invoice's balance and status follow.
 */
export async function reprice(
  rt: RuntimeContext,
  tx: Tx,
  kind: DocumentKind,
  id: string,
): Promise<void> {
  const doc = kind === "invoice" ? await invoiceIn(rt, tx, id) : await estimateIn(rt, tx, id);
  const own = await linesOf(rt, tx, kind, id);
  const rateIds = [...new Set(own.map((l) => l.taxRateId).filter((x): x is string => !!x))];
  const t = tables.accountingTaxRate;
  const rates = rateIds.length
    ? new Map(
        (
          await tx
            .select({ id: t.id, rate: t.rate })
            .from(t)
            .where(and(eq(t.workspaceId, rt.workspaceId), inArray(t.id, rateIds)))
        ).map((r) => [r.id, r.rate]),
      )
    : new Map<string, number>();
  // A sent document keeps the rates it was sent at; a draft takes each rate as it stands now.
  const draft = doc.status === "draft";
  const inputs = own.map((l) => ({
    quantity: l.quantity,
    unitPrice: l.unitPrice,
    discountBps: l.discountBps,
    taxBps: !draft ? l.taxBps : l.taxRateId ? (rates.get(l.taxRateId) ?? 0) : 0,
    discountable: l.kind !== "lateFee",
  }));
  const totals = documentTotals(inputs, discountOf(doc.discountKind, doc.discountValue));
  const now = rt.now();
  for (const [i, l] of own.entries()) {
    const p = totals.lines[i]!;
    const taxBps = inputs[i]!.taxBps;
    if (l.amount !== p.amount || l.tax !== p.tax || l.taxBps !== taxBps || l.position !== i + 1)
      await tx
        .update(lines)
        .set({
          amount: p.amount,
          tax: p.tax,
          taxBps,
          position: i + 1,
          updatedAt: now,
        })
        .where(eq(lines.id, l.id));
  }
  const figures = {
    subtotal: totals.subtotal,
    discountTotal: totals.discount,
    taxTotal: totals.tax,
    total: totals.total,
    updatedAt: now,
  };
  if (kind === "invoice") {
    await tx.update(invoices).set(figures).where(eq(invoices.id, id));
    await refreshInvoice(rt, tx, id);
  } else await tx.update(estimates).set(figures).where(eq(estimates.id, id));
}

/** Recomputes what an invoice has been paid, what it owes, its status and its aging from its allocations and the clock. */
export async function refreshInvoice(rt: RuntimeContext, tx: Tx, id: string) {
  const inv = await invoiceIn(rt, tx, id);
  const a = tables.invoicesAllocation;
  const [applied] = await tx
    .select({ paid: sql<string | null>`sum(${a.amount})` })
    .from(a)
    .where(and(eq(a.workspaceId, rt.workspaceId), eq(a.invoiceId, id)));
  const paid = Number(applied?.paid ?? 0);
  const now = rt.now();
  const figures = {
    sent: inv.sentAt !== null,
    total: inv.total,
    paid,
    credited: inv.credited,
    dueAt: inv.dueAt?.toISOString() ?? null,
  };
  const status = statusOf(figures, now);
  const next = {
    paid,
    balance: balanceOf(figures),
    status,
    aging: agingOf(figures, now),
    paidAt: status === "paid" ? (inv.paidAt ?? now) : null,
  };
  if (
    next.paid !== inv.paid ||
    next.balance !== inv.balance ||
    next.status !== inv.status ||
    next.aging !== inv.aging ||
    (next.paidAt === null) !== (inv.paidAt === null)
  )
    await tx
      .update(invoices)
      .set({ ...next, updatedAt: now })
      .where(eq(invoices.id, id));
}

/** The draft's state check: only a draft's lines and header change. */
export function requireDraft(status: string) {
  if (status !== "draft") throw conflict("not-draft");
}

/** The next free number with the document's prefix, read inside the caller's write. */
export async function nextNumberFor(
  rt: RuntimeContext,
  tx: Tx,
  kind: "invoice" | "estimate" | "creditNote",
): Promise<string> {
  const table = kind === "invoice" ? invoices : kind === "estimate" ? estimates : null;
  const rows = table
    ? await tx
        .select({ n: table.number })
        .from(table)
        .where(and(eq(table.workspaceId, rt.workspaceId), isNotNull(table.number)))
    : [];
  return nextNumber(
    PREFIX[kind],
    rows.map((r) => r.n).filter((n): n is string => !!n),
    FIRST_NUMBER,
  );
}

/** The header a new draft invoice takes. */
export interface DraftHeader {
  title: string;
  customerId: string;
  owner: string | null;
  currency: string;
  discountKind: string;
  discountValue: number;
  notes: string | null;
}

/** Inserts a draft invoice with its number and zero figures; answers with its id. */
export async function createDraft(rt: RuntimeContext, tx: Tx, h: DraftHeader): Promise<string> {
  const now = rt.now();
  const id = rt.newId("invoices-invoice");
  await tx.insert(invoices).values({
    id,
    workspaceId: rt.workspaceId,
    number: await nextNumberFor(rt, tx, "invoice"),
    ...h,
    status: "draft",
    issuedAt: null,
    dueAt: null,
    subtotal: 0,
    discountTotal: 0,
    taxTotal: 0,
    total: 0,
    paid: 0,
    credited: 0,
    balance: 0,
    aging: "notDue",
    sentAt: null,
    paidAt: null,
    reminders: 0,
    lateFee: false,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

/** Copies lines from one document to another, the server's own late fees left out, then prices the copy. */
export async function copyLines(
  rt: RuntimeContext,
  tx: Tx,
  from: { kind: DocumentKind; id: string },
  to: { kind: DocumentKind; id: string },
): Promise<void> {
  const source = (await linesOf(rt, tx, from.kind, from.id)).filter((l) => l.kind === "item");
  const now = rt.now();
  if (source.length)
    await tx.insert(lines).values(
      source.map((l, i) => ({
        id: rt.newId("invoices-line"),
        workspaceId: rt.workspaceId,
        invoiceId: to.kind === "invoice" ? to.id : null,
        estimateId: to.kind === "estimate" ? to.id : null,
        itemId: l.itemId,
        kind: "item",
        description: l.description,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        discountBps: l.discountBps,
        taxRateId: l.taxRateId,
        taxBps: l.taxBps,
        amount: 0,
        tax: 0,
        position: i + 1,
        createdAt: now,
        updatedAt: now,
      })),
    );
  await reprice(rt, tx, to.kind, to.id);
}

/**
 * Sends a draft: refuses one with no lines or a line without a description, prices it, fixes its dates (issued
 * now and due on the customer's terms, unless set) and posts its journal entry. A sent invoice is only refreshed.
 */
export async function issueInvoice(rt: RuntimeContext, tx: Tx, id: string): Promise<void> {
  const inv = await invoiceIn(rt, tx, id);
  if (inv.sentAt !== null) return refreshInvoice(rt, tx, id);
  const own = await linesOf(rt, tx, "invoice", id);
  if (!own.length) throw conflict("no-lines");
  if (own.some((l) => !l.description)) throw conflict("line-without-description");
  await reprice(rt, tx, "invoice", id);
  const customer = await customerIn(rt, tx, inv.customerId);
  const now = rt.now();
  const issuedAt = inv.issuedAt ?? now;
  const dueAt = inv.dueAt ?? new Date(dueDateFor(issuedAt.toISOString(), customer.terms));
  const number = inv.number ?? (await nextNumberFor(rt, tx, "invoice"));
  await tx
    .update(invoices)
    .set({ issuedAt, dueAt, sentAt: now, number, updatedAt: now })
    .where(eq(invoices.id, id));
  const priced = await invoiceIn(rt, tx, id);
  await postEntry(rt, tx, {
    entry: `${id}:issued`,
    document: number,
    memo: `${number} issued`,
    currency: priced.currency,
    customer: priced.customerId,
    lines: invoiceIssued({
      subtotal: priced.subtotal,
      discount: priced.discountTotal,
      tax: priced.taxTotal,
      total: priced.total,
    }),
  });
  await refreshInvoice(rt, tx, id);
}

/**
 * Applies the customer's unapplied payments in the invoice's currency to its balance, oldest first, each
 * allocation posting its receipt; returns how much was applied. Overpayment stays on the payment, unapplied.
 */
export async function applyPayments(rt: RuntimeContext, tx: Tx, id: string): Promise<number> {
  const inv = await invoiceIn(rt, tx, id);
  if (inv.sentAt === null) throw conflict("not-sent");
  let owed = inv.balance;
  if (owed <= 0) return 0;
  const p = tables.accountingPayment;
  const a = tables.invoicesAllocation;
  const payments = await tx
    .select()
    .from(p)
    .where(
      and(
        eq(p.workspaceId, rt.workspaceId),
        eq(p.customerId, inv.customerId),
        eq(p.currency, inv.currency),
      ),
    )
    .orderBy(asc(p.receivedAt), asc(p.id));
  if (!payments.length) return 0;
  const used = await tx
    .select({ payment: a.paymentId, amount: sql<string>`sum(${a.amount})` })
    .from(a)
    .where(
      and(
        eq(a.workspaceId, rt.workspaceId),
        inArray(
          a.paymentId,
          payments.map((x) => x.id),
        ),
      ),
    )
    .groupBy(a.paymentId);
  const usedBy = new Map(used.map((u) => [u.payment, Number(u.amount)]));
  const now = rt.now();
  let applied = 0;
  for (const payment of payments) {
    if (owed <= 0) break;
    const free = payment.amount - (usedBy.get(payment.id) ?? 0);
    if (free <= 0) continue;
    const amount = Math.min(free, owed);
    const allocation = rt.newId("invoices-allocation");
    await tx.insert(a).values({
      id: allocation,
      workspaceId: rt.workspaceId,
      invoiceId: id,
      paymentId: payment.id,
      amount,
      appliedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await postEntry(rt, tx, {
      entry: `${id}:paid:${allocation}`,
      document: inv.number ?? id,
      memo: `Payment applied to ${inv.number ?? id}`,
      currency: inv.currency,
      customer: inv.customerId,
      lines: paymentApplied(amount),
    });
    owed -= amount;
    applied += amount;
  }
  await refreshInvoice(rt, tx, id);
  return applied;
}
