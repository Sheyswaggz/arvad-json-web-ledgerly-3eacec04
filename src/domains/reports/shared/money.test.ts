import { describe, expect, it } from "vitest";
import { isCurrencyCode, minorDigitsOf } from "./money";

describe("minorDigitsOf", () => {
  it("knows each currency's minor unit", () => {
    expect(minorDigitsOf("USD")).toBe(2);
    expect(minorDigitsOf("JPY")).toBe(0);
    expect(minorDigitsOf("BHD")).toBe(3);
  });

  it("reads an unknown code as two decimals", () => {
    expect(minorDigitsOf("ZZZ")).toBe(2);
    expect(minorDigitsOf("not a code")).toBe(2);
  });
});

describe("isCurrencyCode", () => {
  it("accepts three capital letters only", () => {
    expect(isCurrencyCode("GBP")).toBe(true);
    expect(isCurrencyCode("gbp")).toBe(false);
    expect(isCurrencyCode(42)).toBe(false);
  });
});
