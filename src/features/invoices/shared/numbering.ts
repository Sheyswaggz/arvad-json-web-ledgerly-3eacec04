// Document numbers follow the highest number in use with the same prefix and keep its width:
// INV-1042 → INV-1043, EST-0031 → EST-0032. A number is assigned once, by the server, and never reused.

export function nextNumber(prefix: string, existing: readonly string[], start = 1001): string {
  let highest = 0;
  let width = String(start).length;
  const lead = `${prefix}-`;
  for (const n of existing) {
    if (!n.startsWith(lead)) continue;
    const digits = /^(\d+)$/.exec(n.slice(lead.length))?.[1];
    if (!digits) continue;
    highest = Math.max(highest, Number.parseInt(digits, 10));
    width = Math.max(width, digits.length);
  }
  return `${lead}${String(highest === 0 ? start : highest + 1).padStart(width, "0")}`;
}
