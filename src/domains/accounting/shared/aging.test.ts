import { describe, expect, test } from "vitest";
import { agingReport, bucketOf, cashForecast, daysPastDue } from "./aging";

const now = new Date("2026-11-30T15:00:00.000Z");

describe("days past due", () => {
  test("counts whole days, whatever the hour", () => {
    expect(daysPastDue("2026-11-30T23:00:00.000Z", now)).toBe(0);
    expect(daysPastDue("2026-11-29T01:00:00.000Z", now)).toBe(1);
    expect(daysPastDue("2026-12-10T09:00:00.000Z", now)).toBe(-10);
  });
  test("buckets by lateness", () => {
    expect([0, 1, 30, 31, 60, 61, 90, 91].map(bucketOf)).toEqual([
      "notDue",
      "d1to30",
      "d1to30",
      "d31to60",
      "d31to60",
      "d61to90",
      "d61to90",
      "d90plus",
    ]);
  });
});

describe("agingReport", () => {
  test("sums open balances per customer and bucket, the largest first", () => {
    const r = agingReport(
      [
        { customer: "a", balance: 1_000, dueAt: "2026-12-05T00:00:00.000Z" },
        { customer: "a", balance: 500, dueAt: "2026-11-10T00:00:00.000Z" },
        { customer: "b", balance: 4_000, dueAt: "2026-07-01T00:00:00.000Z" },
        { customer: "c", balance: 0, dueAt: "2026-07-01T00:00:00.000Z" },
      ],
      now,
    );
    expect(r.rows.map((x) => x.customer)).toEqual(["b", "a"]);
    expect(r.rows[1]?.buckets).toMatchObject({ notDue: 1_000, d1to30: 500 });
    expect(r.totals.d90plus).toBe(4_000);
    expect(r.total).toBe(5_500);
  });
});

describe("cashForecast", () => {
  test("puts late money in the first week and the rest in its due week", () => {
    const f = cashForecast(
      [
        { customer: "a", balance: 300, dueAt: "2026-11-01T00:00:00.000Z" },
        { customer: "a", balance: 200, dueAt: "2026-12-02T00:00:00.000Z" },
        { customer: "b", balance: 700, dueAt: "2026-12-15T00:00:00.000Z" },
        { customer: "b", balance: 999, dueAt: "2027-06-01T00:00:00.000Z" },
      ],
      now,
      4,
    );
    expect(f.map((w) => w.start)).toEqual(["2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21"]);
    expect(f[0]).toEqual({ start: "2026-11-30", expected: 500, late: 300 });
    expect(f[2]?.expected).toBe(700);
    expect(f.reduce((s, w) => s + w.expected, 0)).toBe(1_200);
  });
});
