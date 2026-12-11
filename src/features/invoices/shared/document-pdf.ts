import { A4, textWidth, wrap, writePdf, type PdfItem, type PdfPage, type Rgb } from "./pdf";

// The printable invoice, estimate or credit note: the seller and the document's number at the top, who it is
// for and its dates, a table of lines that runs on to further pages, then the totals and the notes. Every
// word comes from the caller (the copy catalogue) and every amount arrives formatted, so this file only lays out.

export interface DocumentParty {
  name: string;
  /** Contact, address, email and tax number, each line as it prints. */
  lines: string[];
}

export interface DocumentLine {
  description: string;
  quantity: string;
  unitPrice: string;
  tax: string;
  amount: string;
}

export interface PrintableDocument {
  /** "Invoice", "Estimate": the word at the top right. */
  heading: string;
  number: string;
  title: string;
  seller: DocumentParty;
  customer: DocumentParty;
  /** Issued, due, valid until: label and value. */
  facts: { label: string; value: string }[];
  lines: DocumentLine[];
  /** Subtotal to balance due; `strong` rows print bold. */
  totals: { label: string; value: string; strong?: boolean }[];
  notes: string | null;
}

export interface DocumentLabels {
  billTo: string;
  description: string;
  quantity: string;
  unitPrice: string;
  tax: string;
  amount: string;
  notes: string;
  /** "Page {{n}} of {{count}}". */
  page: (n: number, count: number) => string;
}

const INK: Rgb = [0.11, 0.12, 0.14];
const MUTED: Rgb = [0.42, 0.45, 0.5];
const RULE: Rgb = [0.85, 0.87, 0.9];
const BAND: Rgb = [0.95, 0.96, 0.97];
const MARGIN = 48;
const RIGHT = A4.width - MARGIN;
const BOTTOM = A4.height - 72;
// The table's columns: description from the margin, the four figures right-aligned at these edges.
const COLUMNS = { quantity: 330, unitPrice: 405, tax: 460, amount: RIGHT };
const DESCRIPTION_WIDTH = 230;

/** The document as PDF bytes, A4, on as many pages as its lines need. */
export function documentPdf(
  doc: PrintableDocument,
  labels: DocumentLabels,
): Uint8Array<ArrayBuffer> {
  const pages: PdfItem[][] = [];
  let items: PdfItem[] = [];
  let y = 0;
  const text = (
    x: number,
    size: number,
    t: string,
    o: { bold?: boolean; align?: "right"; color?: Rgb } = {},
  ) => items.push({ kind: "text", x, y, size, text: t, ...o });
  const rule = (at: number) =>
    items.push({
      kind: "rule",
      x1: MARGIN,
      y1: at,
      x2: RIGHT,
      y2: at,
      width: 0.75,
      color: RULE,
    });

  const tableHeader = () => {
    items.push({
      kind: "box",
      x: MARGIN,
      y: y - 13,
      w: RIGHT - MARGIN,
      h: 20,
      fill: BAND,
    });
    text(MARGIN + 6, 8.5, labels.description, { bold: true, color: MUTED });
    text(COLUMNS.quantity, 8.5, labels.quantity, {
      bold: true,
      color: MUTED,
      align: "right",
    });
    text(COLUMNS.unitPrice, 8.5, labels.unitPrice, {
      bold: true,
      color: MUTED,
      align: "right",
    });
    text(COLUMNS.tax, 8.5, labels.tax, {
      bold: true,
      color: MUTED,
      align: "right",
    });
    text(COLUMNS.amount - 6, 8.5, labels.amount, {
      bold: true,
      color: MUTED,
      align: "right",
    });
    y += 22;
  };
  const newPage = () => {
    pages.push(items);
    items = [];
    y = MARGIN + 20;
    text(MARGIN, 9, `${doc.heading} ${doc.number}`, {
      bold: true,
      color: MUTED,
    });
    y += 24;
  };

  // The heading block: seller on the left, the document's word, number and facts on the right.
  y = MARGIN + 14;
  text(MARGIN, 16, doc.seller.name, { bold: true, color: INK });
  text(RIGHT, 20, doc.heading, { bold: true, color: INK, align: "right" });
  y += 18;
  text(RIGHT, 10, doc.number, { color: MUTED, align: "right" });
  const sellerTop = y;
  for (const line of doc.seller.lines) {
    text(MARGIN, 9, line, { color: MUTED });
    y += 12;
  }
  let factsY = sellerTop + 16;
  for (const f of doc.facts) {
    items.push({
      kind: "text",
      x: RIGHT - 110,
      y: factsY,
      size: 9,
      text: f.label,
      color: MUTED,
      align: "right",
    });
    items.push({
      kind: "text",
      x: RIGHT,
      y: factsY,
      size: 9,
      text: f.value,
      color: INK,
      align: "right",
      bold: true,
    });
    factsY += 13;
  }
  y = Math.max(y, factsY) + 18;

  text(MARGIN, 8.5, labels.billTo, { bold: true, color: MUTED });
  y += 14;
  text(MARGIN, 11, doc.customer.name, { bold: true, color: INK });
  y += 14;
  for (const line of doc.customer.lines) {
    text(MARGIN, 9, line, { color: MUTED });
    y += 12;
  }
  y += 14;
  for (const line of wrap(doc.title, 12, RIGHT - MARGIN, true)) {
    text(MARGIN, 12, line, { bold: true, color: INK });
    y += 16;
  }
  y += 10;

  tableHeader();
  for (const line of doc.lines) {
    const rows = wrap(line.description, 9.5, DESCRIPTION_WIDTH);
    const height = rows.length * 12 + 8;
    if (y + height > BOTTOM) {
      newPage();
      tableHeader();
    }
    rows.forEach((r, i) =>
      items.push({
        kind: "text",
        x: MARGIN + 6,
        y: y + i * 12,
        size: 9.5,
        text: r,
        color: INK,
      }),
    );
    text(COLUMNS.quantity, 9.5, line.quantity, { align: "right", color: INK });
    text(COLUMNS.unitPrice, 9.5, line.unitPrice, {
      align: "right",
      color: INK,
    });
    text(COLUMNS.tax, 9.5, line.tax, { align: "right", color: MUTED });
    text(COLUMNS.amount - 6, 9.5, line.amount, { align: "right", color: INK });
    y += height;
    rule(y - 10);
  }

  y += 10;
  if (y + doc.totals.length * 16 > BOTTOM) newPage();
  const labelEdge =
    RIGHT - Math.max(110, ...doc.totals.map((t) => textWidth(t.value, 10, true) + 24));
  for (const t of doc.totals) {
    if (t.strong) rule(y - 11);
    text(labelEdge, 10, t.label, {
      align: "right",
      color: t.strong ? INK : MUTED,
      bold: t.strong,
    });
    text(RIGHT - 6, 10, t.value, {
      align: "right",
      color: INK,
      bold: t.strong,
    });
    y += 16;
  }

  if (doc.notes) {
    y += 16;
    const rows = wrap(doc.notes, 9, RIGHT - MARGIN);
    if (y + 14 + rows.length * 12 > BOTTOM) newPage();
    text(MARGIN, 8.5, labels.notes, { bold: true, color: MUTED });
    y += 14;
    for (const r of rows) {
      text(MARGIN, 9, r, { color: INK });
      y += 12;
    }
  }
  pages.push(items);

  const out: PdfPage[] = pages.map((page, i) => ({
    items: [
      ...page,
      {
        kind: "text",
        x: RIGHT,
        y: A4.height - 36,
        size: 8,
        text: labels.page(i + 1, pages.length),
        color: MUTED,
        align: "right",
      },
    ],
  }));
  return writePdf(out, { title: `${doc.heading} ${doc.number}` });
}
