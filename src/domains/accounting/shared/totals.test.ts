import { describe, expect, test } from "vitest";
import { documentTotals, taxBreakdown } from "./totals";

const line = (quantity: number, unitPrice: number, taxBps = 0, discountBps = 0) => ({
  quantity,
  unitPrice,
  taxBps,
  discountBps,
});

describe("documentTotals", () => {
  test("prices lines and adds tax on top", () => {
    const t = documentTotals([line(2, 4_500, 2_000), line(1.5, 8_000, 2_000)], {
      kind: "none",
    });
    expect(t.subtotal).toBe(21_000);
    expect(t.discount).toBe(0);
    expect(t.tax).toBe(4_200);
    expect(t.total).toBe(25_200);
  });
  test("a line's own discount comes off before tax", () => {
    const t = documentTotals([line(1, 10_000, 1_000, 1_500)], { kind: "none" });
    expect(t.lines[0]).toMatchObject({
      gross: 10_000,
      discount: 1_500,
      amount: 8_500,
      tax: 850,
    });
    expect(t.total).toBe(9_350);
  });
  test("a document percentage discount spreads over the lines, and tax follows the share", () => {
    const t = documentTotals([line(1, 6_000, 2_000), line(1, 4_000, 0)], {
      kind: "percent",
      value: 1_000,
    });
    expect(t.lines.map((l) => l.share)).toEqual([600, 400]);
    expect(t.tax).toBe(1_080);
    expect(t.discount).toBe(1_000);
    expect(t.total).toBe(10_080);
  });
  test("a fixed discount never exceeds the lines", () => {
    const t = documentTotals([line(1, 3_000)], {
      kind: "amount",
      value: 9_999,
    });
    expect(t.discount).toBe(3_000);
    expect(t.total).toBe(0);
  });
  test("the figures always add up, whatever the rounding", () => {
    const t = documentTotals([line(3, 333, 825), line(0.33, 1_999, 2_000, 700), line(7, 11, 500)], {
      kind: "percent",
      value: 333,
    });
    expect(t.total).toBe(t.subtotal - t.discount + t.tax);
    expect(t.lines.reduce((s, l) => s + l.tax, 0)).toBe(t.tax);
  });
  test("a line the discount must not reduce takes no share and is not in the percentage's base", () => {
    const t = documentTotals([line(1, 10_000), { ...line(1, 2_500), discountable: false }], {
      kind: "percent",
      value: 1_000,
    });
    expect(t.lines.map((l) => l.share)).toEqual([1_000, 0]);
    expect(t.total).toBe(11_500);
  });
  test("no lines is a zero document", () => {
    expect(documentTotals([], { kind: "percent", value: 1_000 })).toMatchObject({
      subtotal: 0,
      discount: 0,
      tax: 0,
      total: 0,
    });
  });
});

describe("taxBreakdown", () => {
  test("groups tax by rate, highest first, and leaves untaxed lines out", () => {
    expect(
      taxBreakdown([
        { taxBps: 500, taxable: 1_000, tax: 50 },
        { taxBps: 2_000, taxable: 3_000, tax: 600 },
        { taxBps: 500, taxable: 2_000, tax: 100 },
        { taxBps: 0, taxable: 900, tax: 0 },
      ]),
    ).toEqual([
      { taxBps: 2_000, taxable: 3_000, tax: 600 },
      { taxBps: 500, taxable: 3_000, tax: 150 },
    ]);
  });
});
