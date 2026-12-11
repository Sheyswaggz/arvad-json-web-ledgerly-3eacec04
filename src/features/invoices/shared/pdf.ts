// A small PDF 1.4 writer for documents of text, rules and filled boxes in the two standard Helvetica faces, which
// every PDF reader carries, so no font is embedded. Text is encoded as WinAnsi; a character outside it prints as
// "?". The same items always give the same bytes: no dates, no ids, no compression.

export type Rgb = readonly [number, number, number];

export interface PdfText {
  kind: "text";
  /** From the page's left edge, in points. */
  x: number;
  /** The baseline, from the page's top edge, in points. */
  y: number;
  size: number;
  text: string;
  bold?: boolean;
  /** right: `x` is where the text ends. */
  align?: "left" | "right";
  color?: Rgb;
}

export interface PdfRule {
  kind: "rule";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  color: Rgb;
}

export interface PdfBox {
  kind: "box";
  x: number;
  y: number;
  w: number;
  h: number;
  fill: Rgb;
}

export type PdfItem = PdfText | PdfRule | PdfBox;

export interface PdfPage {
  items: PdfItem[];
}

export const A4 = { width: 595.28, height: 841.89 } as const;

// Advance widths per 1000 units of the font size, for the printable ASCII range 32 to 126 (Adobe's metrics).
const REGULAR = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556,
  556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667,
  611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
  667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500,
  222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556,
  556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667,
  611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
  667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556,
  278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

// The WinAnsi code points that differ from Latin-1, in the range 128 to 159.
const WIN_ANSI_EXTRA: Record<string, number> = {
  "€": 0x80,
  "‚": 0x82,
  ƒ: 0x83,
  "„": 0x84,
  "…": 0x85,
  "†": 0x86,
  "‡": 0x87,
  ˆ: 0x88,
  "‰": 0x89,
  Š: 0x8a,
  "‹": 0x8b,
  Œ: 0x8c,
  Ž: 0x8e,
  "‘": 0x91,
  "’": 0x92,
  "“": 0x93,
  "”": 0x94,
  "•": 0x95,
  "–": 0x96,
  "—": 0x97,
  "˜": 0x98,
  "™": 0x99,
  š: 0x9a,
  "›": 0x9b,
  œ: 0x9c,
  ž: 0x9e,
  Ÿ: 0x9f,
};

/** The text's WinAnsi bytes; a character the encoding lacks becomes "?". */
export function winAnsi(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if ((code >= 32 && code <= 126) || (code >= 160 && code <= 255)) out.push(code);
    else if (WIN_ANSI_EXTRA[ch] !== undefined) out.push(WIN_ANSI_EXTRA[ch]);
    else out.push(0x3f);
  }
  return out;
}

/** The width of a text in points, as the reader lays it out. */
export function textWidth(text: string, size: number, bold = false): number {
  const table = bold ? BOLD : REGULAR;
  return (
    (winAnsi(text).reduce((w, b) => w + (b >= 32 && b <= 126 ? table[b - 32]! : 556), 0) * size) /
    1000
  );
}

/** The text broken into lines no wider than `width`, at spaces; a word wider than a line is cut. */
export function wrap(text: string, size: number, width: number, bold = false): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (textWidth(next, size, bold) <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      let rest = word;
      while (textWidth(rest, size, bold) > width && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && textWidth(rest.slice(0, cut), size, bold) > width) cut--;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    lines.push(line);
  }
  return lines;
}

const num = (n: number) => (Math.round(n * 100) / 100).toString();
const colour = (c: Rgb) => c.map((v) => num(v)).join(" ");

/** A PDF literal string of WinAnsi bytes, with the delimiters and the backslash escaped and high bytes in octal. */
function literal(text: string): string {
  return `(${winAnsi(text)
    .map((b) =>
      b === 0x28 || b === 0x29 || b === 0x5c
        ? `\\${String.fromCharCode(b)}`
        : b > 126
          ? `\\${b.toString(8).padStart(3, "0")}`
          : String.fromCharCode(b),
    )
    .join("")})`;
}

function contentOf(page: PdfPage, height: number): string {
  const ops: string[] = [];
  for (const item of page.items) {
    if (item.kind === "box") {
      ops.push(
        `${colour(item.fill)} rg ${num(item.x)} ${num(height - item.y - item.h)} ${num(item.w)} ${num(item.h)} re f`,
      );
    } else if (item.kind === "rule") {
      ops.push(
        `${colour(item.color)} RG ${num(item.width)} w ${num(item.x1)} ${num(height - item.y1)} m ${num(item.x2)} ${num(height - item.y2)} l S`,
      );
    } else {
      const x =
        item.align === "right" ? item.x - textWidth(item.text, item.size, item.bold) : item.x;
      ops.push(
        `BT /${item.bold ? "F2" : "F1"} ${num(item.size)} Tf ${colour(item.color ?? [0, 0, 0])} rg ${num(x)} ${num(height - item.y)} Td ${literal(item.text)} Tj ET`,
      );
    }
  }
  return ops.join("\n");
}

/** The document's bytes: a catalog, the pages, the two fonts and the document's title. */
export function writePdf(
  pages: readonly PdfPage[],
  info: { title: string },
  size = A4,
): Uint8Array<ArrayBuffer> {
  const objects: string[] = [];
  const add = (body: string) => objects.push(body) as number;
  add("<< /Type /Catalog /Pages 2 0 R >>");
  const pagesIndex = add("");
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  add(`<< /Title ${literal(info.title)} /Producer (Invoices) >>`);
  const kids: number[] = [];
  for (const page of pages) {
    const stream = contentOf(page, size.height);
    const content = add(`<< /Length ${winAnsiLength(stream)} >>\nstream\n${stream}\nendstream`);
    kids.push(
      add(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(size.width)} ${num(size.height)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${content} 0 R >>`,
      ),
    );
  }
  objects[pagesIndex - 1] =
    `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(winAnsiLength(out));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = winAnsiLength(out);
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return bytesOf(out);
}

// Every character the writer emits is a single byte: literals carry only ASCII and octal escapes.
const winAnsiLength = (s: string) => s.length;
const bytesOf = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff);
