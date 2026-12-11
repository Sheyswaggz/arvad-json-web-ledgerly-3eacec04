// A money stat prints its sum in the currency, from the minor units or whole units its field keeps.
import { describe, expect, it } from "vitest";
import { deltaOf } from "./StatCard";
import { moneyFormat } from "./money";

describe("moneyFormat", () => {
  it("moves an amount in cents to dollars, whole amounts without decimals", () => {
    const usd = moneyFormat({ currency: "USD", minorDigits: 2 });
    expect(usd(1_240_000)).toBe("$12,400");
    expect(usd(1_240_050)).toBe("$12,400.50");
    expect(usd(0)).toBe("$0");
    expect(usd(-2_500)).toBe("-$25");
  });

  it("takes whole units as they are, and a currency with no minor unit", () => {
    expect(moneyFormat({ currency: "EUR", minorDigits: 0 })(48_200)).toBe("€48,200");
    expect(moneyFormat({ currency: "JPY", minorDigits: 0 })(1_500_000)).toBe("¥1,500,000");
    expect(moneyFormat({ currency: "GBP", minorDigits: 2 })(99)).toBe("£0.99");
  });

  it("formats the change from an empty previous period as money too", () => {
    const usd = moneyFormat({ currency: "USD", minorDigits: 2 });
    expect(deltaOf({ value: 1_240_000, previous: 0, series: [] }, "vs last week", usd)).toEqual({
      value: "$12,400",
      direction: "up",
      comparison: "vs last week",
    });
    expect(deltaOf({ value: 150, previous: 100, series: [] }, "vs last week", usd)?.value).toBe(
      "50%",
    );
  });

  it("reads a rise as negative and a fall as positive where higher is worse", () => {
    const trend = (value: number) => ({ value, previous: 10, series: [] });
    expect(deltaOf(trend(12), "vs last week", String, false)?.sentiment).toBe("negative");
    expect(deltaOf(trend(8), "vs last week", String, false)?.sentiment).toBe("positive");
    expect(deltaOf(trend(10), "vs last week", String, false)?.sentiment).toBe("neutral");
    expect(deltaOf(trend(12), "vs last week")).not.toHaveProperty("sentiment");
  });
});
