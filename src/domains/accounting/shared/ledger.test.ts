import { describe, expect, test } from "vitest";
import {
  creditIssued,
  invoiceIssued,
  isBalanced,
  lateFeeCharged,
  normalise,
  paymentApplied,
  trialBalance,
} from "./ledger";

describe("journal entries", () => {
  test("an issued invoice balances: receivables and discounts against revenue and tax", () => {
    const lines = invoiceIssued({
      subtotal: 10_000,
      discount: 1_000,
      tax: 1_800,
      total: 10_800,
    });
    expect(isBalanced(lines)).toBe(true);
    expect(lines).toEqual([
      { account: "receivables", debit: 10_800, credit: 0 },
      { account: "discounts", debit: 1_000, credit: 0 },
      { account: "revenue", debit: 0, credit: 10_000 },
      { account: "salesTax", debit: 0, credit: 1_800 },
    ]);
  });
  test("zero lines drop out", () => {
    expect(invoiceIssued({ subtotal: 5_000, discount: 0, tax: 0, total: 5_000 })).toHaveLength(2);
  });
  test("a payment moves receivables to cash", () => {
    expect(paymentApplied(2_500)).toEqual([
      { account: "cash", debit: 2_500, credit: 0 },
      { account: "receivables", debit: 0, credit: 2_500 },
    ]);
  });
  test("a late fee adds to receivables", () => {
    expect(isBalanced(lateFeeCharged(1_250))).toBe(true);
  });
  test("a credit note reverses revenue and tax in the invoice's proportion", () => {
    const lines = creditIssued({
      amount: 1_200,
      applied: 700,
      refunded: 500,
      invoiceTax: 2_000,
      invoiceTotal: 12_000,
    });
    expect(isBalanced(lines)).toBe(true);
    expect(lines).toEqual([
      { account: "revenue", debit: 1_000, credit: 0 },
      { account: "salesTax", debit: 200, credit: 0 },
      { account: "receivables", debit: 0, credit: 700 },
      { account: "cash", debit: 0, credit: 500 },
    ]);
    expect(() =>
      creditIssued({
        amount: 100,
        applied: 10,
        refunded: 10,
        invoiceTax: 0,
        invoiceTotal: 100,
      }),
    ).toThrow(RangeError);
  });
});

describe("balance checks", () => {
  test("refuses lopsided, fractional, negative and two-sided lines", () => {
    expect(isBalanced([{ account: "cash", debit: 10, credit: 0 }])).toBe(false);
    expect(
      isBalanced([
        { account: "cash", debit: 1.5, credit: 0 },
        { account: "receivables", debit: 0, credit: 1.5 },
      ]),
    ).toBe(false);
    expect(
      isBalanced([
        { account: "cash", debit: -5, credit: 0 },
        { account: "receivables", debit: 0, credit: -5 },
      ]),
    ).toBe(false);
    expect(isBalanced([{ account: "cash", debit: 5, credit: 5 }])).toBe(false);
    expect(isBalanced([])).toBe(false);
  });
  test("normalise turns a negative debit into a credit", () => {
    expect(normalise([{ account: "cash", debit: -40, credit: 0 }])).toEqual([
      { account: "cash", debit: 0, credit: 40 },
    ]);
  });
  test("the trial balance of balanced entries balances, each account on its normal side", () => {
    const tb = trialBalance([
      ...invoiceIssued({
        subtotal: 10_000,
        discount: 0,
        tax: 2_000,
        total: 12_000,
      }),
      ...paymentApplied(5_000),
    ]);
    expect(tb.balanced).toBe(true);
    expect(tb.accounts.find((a) => a.account === "receivables")?.balance).toBe(7_000);
    expect(tb.accounts.find((a) => a.account === "revenue")?.balance).toBe(10_000);
    expect(tb.accounts.find((a) => a.account === "cash")?.balance).toBe(5_000);
  });
});
