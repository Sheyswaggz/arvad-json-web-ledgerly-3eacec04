/**
 * One CSV document (RFC 4180, CRLF rows), as the audit log's export writes it. A cell a spreadsheet would read as
 * a formula (=, +, -, @, tab, return) starts with an apostrophe, so an exported label can never run in the
 * reader's spreadsheet; numbers are written as numbers, so a negative figure stays a figure.
 */
export function toCsv(rows: readonly (readonly (string | number | null)[])[]): string {
  const cell = (v: string | number | null) => {
    if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
    const text = v ?? "";
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

/** A file name from a report's name: lower case words joined by dashes, never empty. */
export function csvFileName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return `${slug || "report"}.csv`;
}
