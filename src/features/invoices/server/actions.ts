import { and, eq, max } from "drizzle-orm";
import { isCurrency } from "../../../domains/accounting/shared/money";
import {
  t,
  tables,
  type RuntimeContext,
  type SignedInUser,
  type Tx,
} from "../../../shell/api/server";
import {
  applyPayments,
  copyLines,
  createDraft,
  customerIn,
  estimateIn,
  invoiceIn,
  issueInvoice,
  linesOf,
  nextNumberFor,
  reprice,
  requireDraft,
  taxRateIn,
  type DocumentKind,
} from "./documents";
import {
  conflict,
  estimateRow,
  invoiceRow,
  lineRow,
  type EstimateUpdate,
  type InvoiceUpdate,
  type LineUpdate,
} from "./rows";
import { day, emailCustomer, money, workspaceName } from "./words";

// The module's actions. The shell has checked the caller's permission and workspace and holds the record under a
// lock; each handler checks the document's state, writes, reprices and answers with the record as it now stands.

type Rt = RuntimeContext & { user: SignedInUser };

const invoices = tables.invoicesInvoice;
const estimates = tables.invoicesEstimate;
const lines = tables.invoicesLine;
const DAY = 86_400_000;

/** The header fields a draft takes from a save; everything else the server computes. */
async function headerOf(rt: Rt, tx: Tx, input: InvoiceUpdate | EstimateUpdate) {
  if (input.customer !== undefined) await customerIn(rt, tx, input.customer);
  if (input.currency !== undefined && !isCurrency(input.currency))
    throw conflict("unknown-currency");
  if (input.discountKind === "percent" && (input.discountValue ?? 0) > 10_000)
    throw conflict("discount-over-100");
  return {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.customer !== undefined ? { customerId: input.customer } : {}),
    ...(input.currency !== undefined ? { currency: input.currency } : {}),
    ...(input.discountKind !== undefined ? { discountKind: input.discountKind } : {}),
    ...(input.discountValue !== undefined ? { discountValue: input.discountValue } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.issuedAt !== undefined
      ? { issuedAt: input.issuedAt === null ? null : new Date(input.issuedAt) }
      : {}),
  };
}

// ---------------------------------------------------------------- invoices

export async function invoices_save(rt: Rt, input: InvoiceUpdate) {
  return rt.write(async (tx) => {
    const inv = await invoiceIn(rt, tx, input.id);
    requireDraft(inv.status);
    const header = await headerOf(rt, tx, input);
    const dueAt =
      input.dueAt !== undefined
        ? { dueAt: input.dueAt === null ? null : new Date(input.dueAt) }
        : {};
    await tx
      .update(invoices)
      .set({ ...header, ...dueAt, updatedAt: rt.now() })
      .where(eq(invoices.id, inv.id));
    await reprice(rt, tx, "invoice", inv.id);
    return invoiceRow(await invoiceIn(rt, tx, inv.id));
  });
}

/** A blank line at the end of a draft, at the customer's tax rate, for the editor to fill. */
async function addLine(rt: Rt, tx: Tx, kind: DocumentKind, id: string, customer: string) {
  const c = await customerIn(rt, tx, customer);
  const owner = kind === "invoice" ? lines.invoiceId : lines.estimateId;
  const [last] = await tx
    .select({ position: max(lines.position) })
    .from(lines)
    .where(and(eq(lines.workspaceId, rt.workspaceId), eq(owner, id)));
  const position = (last?.position ?? 0) + 1;
  if (position > 500) throw conflict("too-many-lines");
  const now = rt.now();
  await tx.insert(lines).values({
    id: rt.newId("invoices-line"),
    workspaceId: rt.workspaceId,
    invoiceId: kind === "invoice" ? id : null,
    estimateId: kind === "estimate" ? id : null,
    itemId: null,
    kind: "item",
    description: null,
    quantity: 1,
    unitPrice: 0,
    discountBps: 0,
    taxRateId: c.taxRateId,
    taxBps: 0,
    amount: 0,
    tax: 0,
    position,
    createdAt: now,
    updatedAt: now,
  });
  await reprice(rt, tx, kind, id);
}

export async function invoices_addLine(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const inv = await invoiceIn(rt, tx, input.id);
    requireDraft(inv.status);
    await addLine(rt, tx, "invoice", inv.id, inv.customerId);
    return invoiceRow(await invoiceIn(rt, tx, inv.id));
  });
}

export async function invoices_send(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    await issueInvoice(rt, tx, input.id);
    const inv = await invoiceIn(rt, tx, input.id);
    const customer = await customerIn(rt, tx, inv.customerId);
    const from = await workspaceName(rt, tx);
    const params = {
      number: inv.number ?? "",
      workspace: from,
      amount: money(inv.balance, inv.currency),
      due: day(inv.dueAt),
      title: inv.title,
    };
    emailCustomer(
      rt,
      "invoice",
      customer.email,
      t("invoices.email.invoiceSubject", params),
      t("invoices.email.invoiceBody", params),
    );
    return invoiceRow(inv);
  });
}

export async function invoices_applyPayments(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const applied = await applyPayments(rt, tx, input.id);
    if (applied === 0) throw conflict("nothing-to-apply");
    return invoiceRow(await invoiceIn(rt, tx, input.id));
  });
}

/** Asks for the balance through the payments adapter's checkout and emails the customer that it is waiting. */
export async function invoices_requestPayment(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const inv = await invoiceIn(rt, tx, input.id);
    if (inv.sentAt === null) throw conflict("not-sent");
    if (inv.balance <= 0) throw conflict("nothing-owed");
    const customer = await customerIn(rt, tx, inv.customerId);
    rt.send({
      adapter: "payments",
      kind: "invoices.checkout",
      recipient: customer.email,
      payload: {
        invoice: inv.id,
        number: inv.number,
        amount: inv.balance,
        currency: inv.currency,
        customer: customer.id,
      },
      redact: false,
    });
    const params = {
      number: inv.number ?? "",
      workspace: await workspaceName(rt, tx),
      amount: money(inv.balance, inv.currency),
      due: day(inv.dueAt),
      title: inv.title,
    };
    emailCustomer(
      rt,
      "paymentRequest",
      customer.email,
      t("invoices.email.requestSubject", params),
      t("invoices.email.requestBody", params),
    );
    return invoiceRow(inv);
  });
}

/** A new draft with the invoice's customer, header and lines; answers with the new draft. */
export async function invoices_duplicate(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const inv = await invoiceIn(rt, tx, input.id);
    const id = await createDraft(rt, tx, {
      title: inv.title,
      customerId: inv.customerId,
      owner: rt.user.id,
      currency: inv.currency,
      discountKind: inv.discountKind,
      discountValue: inv.discountValue,
      notes: inv.notes,
    });
    await copyLines(rt, tx, { kind: "invoice", id: inv.id }, { kind: "invoice", id });
    return invoiceRow(await invoiceIn(rt, tx, id));
  });
}

export async function invoices_discard(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const inv = await invoiceIn(rt, tx, input.id);
    requireDraft(inv.status);
    await tx
      .delete(lines)
      .where(and(eq(lines.workspaceId, rt.workspaceId), eq(lines.invoiceId, inv.id)));
    await tx.delete(invoices).where(eq(invoices.id, inv.id));
    return { ok: true as const };
  });
}

// ---------------------------------------------------------------- lines

/** The draft a line belongs to, refused when the document has been sent. */
async function draftOf(
  rt: Rt,
  tx: Tx,
  line: { invoiceId: string | null; estimateId: string | null },
) {
  if (line.invoiceId) {
    const inv = await invoiceIn(rt, tx, line.invoiceId);
    requireDraft(inv.status);
    return { kind: "invoice" as const, id: inv.id };
  }
  if (line.estimateId) {
    const est = await estimateIn(rt, tx, line.estimateId);
    requireDraft(est.status);
    return { kind: "estimate" as const, id: est.id };
  }
  throw conflict("orphan-line");
}

async function lineIn(rt: Rt, tx: Tx, id: string) {
  const [row] = await tx
    .select()
    .from(lines)
    .where(and(eq(lines.workspaceId, rt.workspaceId), eq(lines.id, id)))
    .limit(1);
  if (!row) throw conflict("not-found");
  return row;
}

/**
 * Changes a draft's line. Picking a catalogue item fills the description, the price and the tax rate from it,
 * unless the same save sets them; the server's late-fee lines are not edited.
 */
export async function lines_save(rt: Rt, input: LineUpdate) {
  return rt.write(async (tx) => {
    const l = await lineIn(rt, tx, input.id);
    if (l.kind !== "item") throw conflict("server-line");
    const doc = await draftOf(rt, tx, l);
    const next: Partial<typeof lines.$inferInsert> = {};
    if (input.item !== undefined && input.item !== null && input.item !== l.itemId) {
      const it = tables.invoicesItem;
      const [item] = await tx
        .select()
        .from(it)
        .where(and(eq(it.workspaceId, rt.workspaceId), eq(it.id, input.item)))
        .limit(1);
      if (!item) throw conflict("unknown-item");
      Object.assign(next, {
        itemId: item.id,
        description: item.name,
        unitPrice: item.unitPrice,
        ...(item.taxRateId ? { taxRateId: item.taxRateId } : {}),
      });
    } else if (input.item === null) next.itemId = null;
    if (input.description !== undefined) next.description = input.description;
    if (input.quantity !== undefined) next.quantity = input.quantity;
    if (input.unitPrice !== undefined) next.unitPrice = input.unitPrice;
    if (input.discountBps !== undefined) next.discountBps = input.discountBps;
    if (input.taxRate !== undefined) {
      if (input.taxRate !== null) await taxRateIn(rt, tx, input.taxRate);
      next.taxRateId = input.taxRate;
    }
    await tx
      .update(lines)
      .set({ ...next, updatedAt: rt.now() })
      .where(eq(lines.id, l.id));
    await reprice(rt, tx, doc.kind, doc.id);
    return lineRow(await lineIn(rt, tx, l.id));
  });
}

export async function lines_drop(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const l = await lineIn(rt, tx, input.id);
    const doc = await draftOf(rt, tx, l);
    await tx.delete(lines).where(eq(lines.id, l.id));
    await reprice(rt, tx, doc.kind, doc.id);
    return { ok: true as const };
  });
}

// ---------------------------------------------------------------- estimates

export async function estimates_save(rt: Rt, input: EstimateUpdate) {
  return rt.write(async (tx) => {
    const est = await estimateIn(rt, tx, input.id);
    requireDraft(est.status);
    const header = await headerOf(rt, tx, input);
    const validUntil =
      input.validUntil !== undefined
        ? {
            validUntil: input.validUntil === null ? null : new Date(input.validUntil),
          }
        : {};
    await tx
      .update(estimates)
      .set({ ...header, ...validUntil, updatedAt: rt.now() })
      .where(eq(estimates.id, est.id));
    await reprice(rt, tx, "estimate", est.id);
    return estimateRow(await estimateIn(rt, tx, est.id));
  });
}

export async function estimates_addLine(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const est = await estimateIn(rt, tx, input.id);
    requireDraft(est.status);
    await addLine(rt, tx, "estimate", est.id, est.customerId);
    return estimateRow(await estimateIn(rt, tx, est.id));
  });
}

/** Sends a draft estimate: priced, dated today, valid for thirty days unless a date is set, and emailed. */
export async function estimates_send(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const est = await estimateIn(rt, tx, input.id);
    requireDraft(est.status);
    const own = await linesOf(rt, tx, "estimate", est.id);
    if (!own.length) throw conflict("no-lines");
    if (own.some((l) => !l.description)) throw conflict("line-without-description");
    await reprice(rt, tx, "estimate", est.id);
    const now = rt.now();
    const validUntil = est.validUntil ?? new Date(now.getTime() + 30 * DAY);
    const number = est.number ?? (await nextNumberFor(rt, tx, "estimate"));
    await tx
      .update(estimates)
      .set({
        status: "sent",
        issuedAt: now,
        validUntil,
        number,
        updatedAt: now,
      })
      .where(eq(estimates.id, est.id));
    const sent = await estimateIn(rt, tx, est.id);
    const customer = await customerIn(rt, tx, sent.customerId);
    const params = {
      number,
      workspace: await workspaceName(rt, tx),
      amount: money(sent.total, sent.currency),
      due: day(validUntil),
      title: sent.title,
    };
    emailCustomer(
      rt,
      "estimate",
      customer.email,
      t("invoices.email.estimateSubject", params),
      t("invoices.email.estimateBody", params),
    );
    return estimateRow(sent);
  });
}

async function decide(rt: Rt, id: string, status: "accepted" | "declined") {
  return rt.write(async (tx) => {
    const est = await estimateIn(rt, tx, id);
    // A client may answer before the estimate is sent: the answer is recorded either way.
    if (est.status !== "draft" && est.status !== "sent") throw conflict("not-sent");
    const now = rt.now();
    await tx
      .update(estimates)
      .set({ status, decidedAt: now, updatedAt: now })
      .where(eq(estimates.id, est.id));
    return estimateRow(await estimateIn(rt, tx, est.id));
  });
}

export const estimates_accept = (rt: Rt, input: { id: string }) => decide(rt, input.id, "accepted");
export const estimates_decline = (rt: Rt, input: { id: string }) =>
  decide(rt, input.id, "declined");

/** Turns an estimate the client has not declined into a draft invoice with its lines; the estimate points at the invoice. */
export async function estimates_convert(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const est = await estimateIn(rt, tx, input.id);
    if (est.status === "declined" || est.status === "converted") throw conflict("not-convertible");
    const now = rt.now();
    const id = await createDraft(rt, tx, {
      title: est.title,
      customerId: est.customerId,
      owner: est.owner ?? rt.user.id,
      currency: est.currency,
      discountKind: est.discountKind,
      discountValue: est.discountValue,
      notes: est.notes,
    });
    await copyLines(rt, tx, { kind: "estimate", id: est.id }, { kind: "invoice", id });
    await tx
      .update(estimates)
      .set({
        status: "converted",
        invoiceId: id,
        decidedAt: est.decidedAt ?? now,
        updatedAt: now,
      })
      .where(eq(estimates.id, est.id));
    return estimateRow(await estimateIn(rt, tx, est.id));
  });
}

export async function estimates_discard(rt: Rt, input: { id: string }) {
  return rt.write(async (tx) => {
    const est = await estimateIn(rt, tx, input.id);
    requireDraft(est.status);
    await tx
      .delete(lines)
      .where(and(eq(lines.workspaceId, rt.workspaceId), eq(lines.estimateId, est.id)));
    await tx.delete(estimates).where(eq(estimates.id, est.id));
    return { ok: true as const };
  });
}
