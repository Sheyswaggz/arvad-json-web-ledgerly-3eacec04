import { describe, expect, test } from "vitest";
import {
  allocate,
  divideRounded,
  formatMoney,
  formatMoneyCode,
  formatRate,
  multiply,
  parseAmount,
  percentOf,
  sumMinor,
} from "./money";

describe("rounding", () => {
  test("divides half away from zero", () => {
    expect(divideRounded(5, 2)).toBe(3);
    expect(divideRounded(-5, 2)).toBe(-3);
    expect(divideRounded(4, 3)).toBe(1);
    expect(() => divideRounded(1, 0)).toThrow(RangeError);
  });
  test("takes a basis-point share once", () => {
    expect(percentOf(12_345, 2_000)).toBe(2_469);
    expect(percentOf(5, 5_000)).toBe(3);
    expect(percentOf(0, 2_000)).toBe(0);
  });
  test("multiplies a unit price by a two-decimal quantity without float drift", () => {
    expect(multiply(4_800, 2.5)).toBe(12_000);
    expect(multiply(1_999, 0.33)).toBe(660);
    expect(multiply(10, 0.1)).toBe(1);
  });
  test("sums whole amounts and refuses fractions", () => {
    expect(sumMinor([1, 2, 3])).toBe(6);
    expect(() => sumMinor([1.5])).toThrow(RangeError);
  });
});

describe("allocate", () => {
  test("parts add up to the amount exactly", () => {
    const parts = allocate(100, [1, 1, 1]);
    expect(parts).toEqual([34, 33, 33]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(100);
  });
  test("follows the weights and gives zero weights nothing", () => {
    expect(allocate(1_000, [3_000, 0, 1_000])).toEqual([750, 0, 250]);
  });
  test("a negative amount splits the same way", () => {
    expect(allocate(-10, [1, 2])).toEqual([-3, -7]);
  });
  test("with no positive weight the first part takes it all", () => {
    expect(allocate(7, [0, 0])).toEqual([7, 0]);
    expect(allocate(7, [])).toEqual([]);
  });
});

describe("parsing and formatting", () => {
  test("reads typed amounts in the currency's minor units", () => {
    expect(parseAmount("1,250.5", "USD")).toBe(125_050);
    expect(parseAmount("12", "USD")).toBe(1_200);
    expect(parseAmount("0.99", "EUR")).toBe(99);
    expect(parseAmount("12000", "JPY")).toBe(12_000);
  });
  test("refuses what is not an amount", () => {
    expect(parseAmount("-3", "USD")).toBeNull();
    expect(parseAmount("1.234", "USD")).toBeNull();
    expect(parseAmount("1.5", "JPY")).toBeNull();
    expect(parseAmount("abc", "USD")).toBeNull();
    expect(parseAmount("", "USD")).toBeNull();
  });
  test("formats with the symbol, or the code for documents", () => {
    expect(formatMoney(125_050, "USD")).toBe("$1,250.50");
    expect(formatMoney(12_000, "JPY")).toBe("¥12,000");
    expect(formatMoneyCode(125_050, "EUR")).toBe("EUR 1,250.50");
  });
  test("formats basis points as a percentage", () => {
    expect(formatRate(2_000)).toBe("20%");
    expect(formatRate(825)).toBe("8.25%");
  });
});
