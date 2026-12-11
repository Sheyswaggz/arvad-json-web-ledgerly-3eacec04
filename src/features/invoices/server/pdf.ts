import { formatMoneyCode, formatRate } from "../../../domains/accounting/shared/money";
import {
  MODULE_CONFIG,
  storeFile,
  t,
  type CopyKey,
  type RuntimeContext,
  type ServerFile,
  type SignedInUser,
  type Tx,
} from "../../../shell/api/server";
import { documentPdf } from "../shared/document-pdf";
import { customerIn, estimateIn, invoiceIn, linesOf, type DocumentKind } from "./documents";
import { day, workspaceName } from "./words";

// The printable invoice and estimate, built on the server from the stored records and kept in the workspace's
// files for members who may read them. Amounts print with their currency code, which every PDF reader's standard
// font can draw.

type Rt = RuntimeContext & { user: SignedInUser };

interface Printed {
  kind: DocumentKind;
  id: string;
  heading: CopyKey;
  number: string | null;
  title: string;
  currency: string;
  customerId: string;
  notes: string | null;
  facts: { label: string; value: string }[];
  totals: { label: string; amount: number; strong?: boolean }[];
}

const quantity = (q: number) => q.toLocaleString("en-US", { maximumFractionDigits: 2 });

const taxWord = () => t(`invoices.taxLabel.${MODULE_CONFIG.invoices.taxLabel}` as CopyKey);

const figures = (d: {
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
}) => [
  { label: t("invoices.totals.subtotal"), amount: d.subtotal },
  ...(d.discountTotal ? [{ label: t("invoices.totals.discount"), amount: -d.discountTotal }] : []),
  { label: taxWord(), amount: d.taxTotal },
  { label: t("invoices.totals.total"), amount: d.total, strong: true },
];

async function pdfBytes(rt: Rt, tx: Tx, doc: Printed) {
  const customer = await customerIn(rt, tx, doc.customerId);
  const lines = await linesOf(rt, tx, doc.kind, doc.id);
  const m = (minor: number) => formatMoneyCode(minor, doc.currency);
  return documentPdf(
    {
      heading: t(doc.heading),
      number: doc.number ?? "",
      title: doc.title,
      seller: { name: await workspaceName(rt, tx), lines: [] },
      customer: {
        name: customer.name,
        lines: [customer.contact, customer.address, customer.email, customer.taxNumber].filter(
          (x): x is string => !!x,
        ),
      },
      facts: doc.facts.filter((f) => f.value !== ""),
      lines: lines.map((l) => ({
        description: l.kind === "lateFee" ? t("invoices.line.kind.lateFee") : (l.description ?? ""),
        quantity: quantity(Number(l.quantity)),
        unitPrice: m(l.unitPrice),
        tax: l.taxBps ? formatRate(l.taxBps) : "",
        amount: m(l.amount),
      })),
      totals: doc.totals.map((x) => ({
        label: x.label,
        value: m(x.amount),
        ...(x.strong ? { strong: true } : {}),
      })),
      notes: doc.notes,
    },
    {
      billTo: t("invoices.pdf.billTo"),
      description: t("invoices.pdf.description"),
      quantity: t("invoices.pdf.quantity"),
      unitPrice: t("invoices.pdf.unitPrice"),
      tax: taxWord(),
      amount: t("invoices.pdf.amount"),
      notes: t("invoices.pdf.notes"),
      page: (n, count) => t("invoices.pdf.page", { n: String(n), count: String(count) }),
    },
  );
}

// The file is stored after the read's transaction closes: storing opens a write of its own.
const stored = (rt: Rt, doc: { number: string | null; title: string }, bytes: Uint8Array) =>
  storeFile(rt, {
    name: `${doc.number ?? doc.title}.pdf`,
    type: "application/pdf",
    bytes,
    permission: "accounting.read",
  });

/** The invoice as a PDF in the workspace's files: its lines, figures, what was paid and credited, and the balance. */
export async function invoices_pdf(rt: Rt, input: { id: string }): Promise<ServerFile> {
  const [inv, bytes] = await rt.write(async (tx) => {
    const inv = await invoiceIn(rt, tx, input.id);
    const doc: Printed = {
      kind: "invoice",
      id: inv.id,
      heading: "invoices.pdf.invoice",
      number: inv.number,
      title: inv.title,
      currency: inv.currency,
      customerId: inv.customerId,
      notes: inv.notes,
      facts: [
        { label: t("invoices.pdf.issued"), value: day(inv.issuedAt) },
        { label: t("invoices.pdf.due"), value: day(inv.dueAt) },
      ],
      totals: [
        ...figures(inv),
        ...(inv.paid ? [{ label: t("invoices.totals.paid"), amount: -inv.paid }] : []),
        ...(inv.credited ? [{ label: t("invoices.totals.credited"), amount: -inv.credited }] : []),
        ...(inv.status !== "draft"
          ? [
              {
                label: t("invoices.totals.balance"),
                amount: inv.balance,
                strong: true,
              },
            ]
          : []),
      ],
    };
    return [inv, await pdfBytes(rt, tx, doc)] as const;
  });
  return stored(rt, inv, bytes);
}

/** The estimate as a PDF in the workspace's files: its lines, figures and the day it is valid until. */
export async function estimates_pdf(rt: Rt, input: { id: string }): Promise<ServerFile> {
  const [est, bytes] = await rt.write(async (tx) => {
    const est = await estimateIn(rt, tx, input.id);
    const doc: Printed = {
      kind: "estimate",
      id: est.id,
      heading: "invoices.pdf.estimate",
      number: est.number,
      title: est.title,
      currency: est.currency,
      customerId: est.customerId,
      notes: est.notes,
      facts: [
        { label: t("invoices.pdf.issued"), value: day(est.issuedAt) },
        { label: t("invoices.pdf.validUntil"), value: day(est.validUntil) },
      ],
      totals: figures(est),
    };
    return [est, await pdfBytes(rt, tx, doc)] as const;
  });
  return stored(rt, est, bytes);
}
