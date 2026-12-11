import { describe, expect, it } from "vitest";
import { EMAIL_ROWS, reportEmail } from "./email";
import { okOutcome, problemOutcome } from "./outcome";
import { echo, resolvedOf } from "./testing";

const ctx = { t: echo, currency: "USD", people: new Map<string, string>() };

describe("reportEmail", () => {
  it("lists the total and a line per row", () => {
    const outcome = okOutcome(
      {
        categories: ["lead", "won"],
        series: [{ key: "value", values: [4, 2] }],
        total: 6,
        previous: null,
        truncated: false,
      },
      new Date("2026-11-30T08:00:00Z"),
    );
    const email = reportEmail(
      { name: "Pipeline", frequency: "weekly", report: resolvedOf(), outcome },
      ctx,
    );
    expect(email.subject).toBe(
      "reports.email.subject(name=Pipeline,frequency=reports.schedule.frequency.weekly)",
    );
    expect(email.text.split("\n")).toEqual([
      "Pipeline",
      "",
      "reports.email.total(measure=test.count,value=6)",
      "",
      "test.lead: 4",
      "test.won: 2",
    ]);
  });

  it("cuts the list and says how many rows the app holds", () => {
    const categories = Array.from({ length: EMAIL_ROWS + 3 }, (_, i) => `u${i}`);
    const outcome = okOutcome(
      {
        categories,
        series: [{ key: "value", values: categories.map(() => 1) }],
        total: categories.length,
        previous: null,
        truncated: false,
      },
      new Date("2026-11-30T08:00:00Z"),
    );
    const email = reportEmail(
      { name: "By owner", frequency: "daily", report: resolvedOf({ groupBy: "owner" }), outcome },
      ctx,
    );
    expect(email.text).toContain("reports.email.more(count=3)");
  });

  it("says the report could not run instead of listing figures", () => {
    const email = reportEmail(
      {
        name: "Broken",
        frequency: "monthly",
        report: null,
        outcome: problemOutcome("unknown-measure"),
      },
      ctx,
    );
    expect(email.text).toBe("reports.email.unavailable(name=Broken)");
  });

  it("writes money in the run's currency and names referenced records", () => {
    const outcome = okOutcome(
      {
        categories: ["p1", "~other"],
        series: [{ key: "value", values: [1500, 200] }],
        total: 1700,
        previous: null,
        truncated: false,
        labels: { p1: "Proposal" },
        money: { currency: "JPY", excluded: 0 },
      },
      new Date("2026-11-30T08:00:00Z"),
    );
    const email = reportEmail(
      {
        name: "Billed",
        frequency: "monthly",
        report: resolvedOf({ measure: "billed", groupBy: "phase" }),
        outcome,
      },
      ctx,
    );
    expect(email.text.split("\n").slice(2)).toEqual([
      "reports.email.total(measure=test.billed,value=¥1,700)",
      "",
      "Proposal: ¥1,500",
      "reports.value.other: ¥200",
    ]);
  });
});
