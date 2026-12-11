import { describe, expect, it } from "vitest";
import { ageLabel, bucketLabel, currencyOf, formatValue, keyLabel, resultTable } from "./labels";
import { NONE, OTHER } from "./result";
import { echo, resolvedOf, SOURCE } from "./testing";

const ctx = { t: echo, bucket: "month" as const, people: new Map([["u1", "Bea Lindqvist"]]) };
const dim = (id: string) => SOURCE.dimensions.find((d) => d.id === id)!;

describe("keyLabel", () => {
  it("labels enum values, people, flags, missing values and the folded series", () => {
    expect(keyLabel(dim("stage"), "won", ctx)).toBe("test.won");
    expect(keyLabel(dim("stage"), "archived", ctx)).toBe("archived");
    expect(keyLabel(dim("owner"), "u1", ctx)).toBe("Bea Lindqvist");
    expect(keyLabel(dim("owner"), "u9", ctx)).toBe("reports.value.formerMember");
    expect(keyLabel(dim("owner"), NONE, ctx)).toBe("reports.value.nobody");
    expect(keyLabel(dim("stage"), NONE, ctx)).toBe("reports.value.none");
    expect(keyLabel(dim("hot"), "true", ctx)).toBe("test.yes");
    expect(keyLabel(dim("stage"), OTHER, ctx)).toBe("reports.value.other");
  });

  it("names date and age buckets", () => {
    expect(bucketLabel("2026-10-01", "month", echo)).toBe("Oct 2026");
    expect(bucketLabel("2026-10-01", "quarter", echo)).toBe(
      "reports.bucket.quarterOf(quarter=4,year=2026)",
    );
    expect(bucketLabel("2026-11-30", "week", echo)).toBe("30 Nov");
    expect(ageLabel("31-60", echo)).toBe("reports.age.span(from=31,to=60)");
    expect(ageLabel("over-90", echo)).toBe("reports.age.over(days=90)");
    expect(ageLabel("ahead", echo)).toBe("reports.age.ahead");
  });
});

describe("formatValue", () => {
  it("formats money, plain numbers and durations", () => {
    const c = { t: echo, currency: "USD" };
    expect(formatValue(18400.5, "money", c)).toBe("$18,401");
    expect(formatValue(1234, "number", c)).toBe("1,234");
    expect(formatValue(4.25, "hours", c)).toBe("reports.unit.hours(value=4.3)");
  });
});

describe("resultTable", () => {
  it("writes a header and a row per category, figures rounded to two places", () => {
    const report = resolvedOf({ measure: "avg" });
    const rows = resultTable(
      report,
      { categories: ["lead", NONE], series: [{ key: "value", values: [1.23456, 2] }] },
      { t: echo, people: new Map() },
    );
    expect(rows).toEqual([
      ["test.stage", "test.avg"],
      ["test.lead", 1.23],
      ["reports.value.none", 2],
    ]);
  });
});

describe("a reference's labels", () => {
  const labels = { p1: "Proposal" };

  it("reads the run's names, with anything unnamed as Other", () => {
    expect(keyLabel(dim("phase"), "p1", { ...ctx, labels })).toBe("Proposal");
    expect(keyLabel(dim("phase"), "p9", { ...ctx, labels })).toBe("reports.value.other");
    expect(keyLabel(dim("phase"), "p1", ctx)).toBe("reports.value.other");
    expect(keyLabel(dim("phase"), OTHER, { ...ctx, labels })).toBe("reports.value.other");
    expect(keyLabel(dim("phase"), NONE, { ...ctx, labels })).toBe("reports.value.none");
  });

  it("names a table's rows from the result it draws", () => {
    const rows = resultTable(
      resolvedOf({ groupBy: "phase" }),
      { categories: ["p1", OTHER], series: [{ key: "value", values: [3, 1] }], labels },
      { t: echo, people: new Map() },
    );
    expect(rows.map((r) => r[0])).toEqual(["test.phase", "Proposal", "reports.value.other"]);
  });
});

describe("currencyOf", () => {
  it("takes the run's currency over the fallback", () => {
    expect(currencyOf({ money: { currency: "JPY" } }, "USD")).toBe("JPY");
    expect(currencyOf({}, "USD")).toBe("USD");
    expect(currencyOf(undefined, "EUR")).toBe("EUR");
  });

  it("formats money in the currency given", () => {
    expect(formatValue(1200, "money", { t: echo, currency: "JPY" })).toBe("¥1,200");
    expect(formatValue(1200, "money", { t: echo, currency: "EUR" })).toBe("€1,200");
  });
});
