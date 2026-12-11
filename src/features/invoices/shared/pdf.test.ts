import { describe, expect, test } from "vitest";
import { documentPdf, type DocumentLabels, type PrintableDocument } from "./document-pdf";
import { textWidth, winAnsi, wrap, writePdf } from "./pdf";

const latin1 = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join("");

/** Each xref offset points at the start of its object, as a reader seeks it. */
function checkXref(text: string) {
  const start = Number(/startxref\n(\d+)\n%%EOF/.exec(text)?.[1]);
  expect(text.slice(start, start + 4)).toBe("xref");
  const offsets = [...text.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  offsets.forEach((o, i) => expect(text.slice(o).startsWith(`${i + 1} 0 obj`)).toBe(true));
  return offsets.length;
}

describe("writePdf", () => {
  test("writes a valid file: header, objects at their xref offsets, trailer", () => {
    const text = latin1(
      writePdf([{ items: [{ kind: "text", x: 10, y: 20, size: 12, text: "Hello" }] }], {
        title: "T",
      }),
    );
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text.endsWith("%%EOF\n")).toBe(true);
    expect(checkXref(text)).toBe(7);
    expect(text).toContain("/Count 1");
    expect(text).toContain("(Hello) Tj");
  });
  test("each stream's length is its byte count", () => {
    const text = latin1(
      writePdf(
        [
          {
            items: [{ kind: "text", x: 1, y: 1, size: 9, text: "Café (draft) \\ €5" }],
          },
        ],
        { title: "T" },
      ),
    );
    const m = /<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/.exec(text);
    expect(Number(m?.[1])).toBe(m?.[2]?.length);
    expect(m?.[2]).toContain("(Caf\\351 \\(draft\\) \\\\ \\2005) Tj");
  });
  test("the same document gives the same bytes", () => {
    const page = {
      items: [
        {
          kind: "box" as const,
          x: 0,
          y: 0,
          w: 10,
          h: 10,
          fill: [1, 0, 0] as const,
        },
      ],
    };
    expect(writePdf([page], { title: "A" })).toEqual(writePdf([page], { title: "A" }));
  });
});

describe("text", () => {
  test("encodes WinAnsi and replaces what it lacks", () => {
    expect(winAnsi("A€é₹")).toEqual([0x41, 0x80, 0xe9, 0x3f]);
  });
  test("measures with the font's widths, bold wider", () => {
    expect(textWidth("Hello", 10)).toBeCloseTo(22.78, 1);
    expect(textWidth("Hello", 10, true)).toBeGreaterThan(textWidth("Hello", 10));
  });
  test("wraps at spaces within the width and cuts a word that cannot fit", () => {
    const lines = wrap("Design and build of the spring catalogue landing pages", 10, 100);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(textWidth(l, 10)).toBeLessThanOrEqual(100);
    expect(
      wrap("Supercalifragilisticexpialidocious", 10, 40).every((l) => textWidth(l, 10) <= 40),
    ).toBe(true);
    expect(wrap("One\nTwo", 10, 200)).toEqual(["One", "Two"]);
  });
});

const labels: DocumentLabels = {
  billTo: "Bill to",
  description: "Description",
  quantity: "Qty",
  unitPrice: "Unit price",
  tax: "Tax",
  amount: "Amount",
  notes: "Notes",
  page: (n, count) => `Page ${n} of ${count}`,
};

const doc = (lines: number): PrintableDocument => ({
  heading: "Invoice",
  number: "INV-1042",
  title: "Website redesign, phase two",
  seller: { name: "Northwind Studio", lines: ["12 Harbour Road, Leith"] },
  customer: {
    name: "Fernhill Bakery",
    lines: ["Ada Brown", "accounts@fernhill.example"],
  },
  facts: [
    { label: "Issued", value: "2 Nov 2026" },
    { label: "Due", value: "2 Dec 2026" },
  ],
  lines: Array.from({ length: lines }, (_, i) => ({
    description: `Line ${i + 1}: discovery workshop and written findings`,
    quantity: "1",
    unitPrice: "USD 950.00",
    tax: "20%",
    amount: "USD 950.00",
  })),
  totals: [
    { label: "Subtotal", value: "USD 950.00" },
    { label: "Balance due", value: "USD 1,140.00", strong: true },
  ],
  notes: "Thank you for your business.",
});

describe("documentPdf", () => {
  test("a short document fits one page with its page number", () => {
    const text = latin1(documentPdf(doc(3), labels));
    expect(text).toContain("/Count 1");
    expect(text).toContain("(Page 1 of 1) Tj");
    expect(text).toContain("(INV-1042) Tj");
    checkXref(text);
  });
  test("many lines run on to more pages, each numbered", () => {
    const text = latin1(documentPdf(doc(60), labels));
    const count = Number(/\/Count (\d+)/.exec(text)?.[1]);
    expect(count).toBeGreaterThan(1);
    expect(text).toContain(`(Page ${count} of ${count}) Tj`);
    checkXref(text);
  });
});
