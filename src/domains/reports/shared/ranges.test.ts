import { describe, expect, it } from "vitest";
import { ageCuts, ageKeys, bucketKey, bucketKeys, previousWindow, rangeWindow } from "./ranges";

const at = (iso: string) => new Date(iso);

describe("buckets", () => {
  it("starts weeks on Monday and quarters on their first month", () => {
    expect(bucketKey(at("2026-11-30T10:00:00Z"), "week")).toBe("2026-11-30");
    expect(bucketKey(at("2026-12-06T23:59:00Z"), "week")).toBe("2026-11-30");
    expect(bucketKey(at("2026-11-15T00:00:00Z"), "quarter")).toBe("2026-10-01");
    expect(bucketKey(at("2026-11-15T00:00:00Z"), "year")).toBe("2026-01-01");
  });

  it("lists every bucket between two keys with none missing", () => {
    expect(bucketKeys("2026-09-14", "2026-12-02", "month")).toEqual([
      "2026-09-01",
      "2026-10-01",
      "2026-11-01",
      "2026-12-01",
    ]);
    expect(bucketKeys("2025-12-30", "2026-01-02", "day")).toHaveLength(4);
  });

  it("keeps the latest buckets of a span past the limit", () => {
    const keys = bucketKeys("2020-01-01", "2026-01-01", "day");
    expect(keys).toHaveLength(120);
    expect(keys.at(-1)).toBe("2026-01-01");
  });
});

describe("periods", () => {
  const now = at("2026-11-30T12:00:00Z");
  it("ends every window now and starts it at the preset", () => {
    expect(rangeWindow("all", now)).toBeNull();
    expect(rangeWindow("last7", now)?.from.toISOString()).toBe("2026-11-23T12:00:00.000Z");
    expect(rangeWindow("thisMonth", now)?.from.toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(rangeWindow("thisQuarter", now)?.from.toISOString()).toBe("2026-10-01T00:00:00.000Z");
  });

  it("compares with the window of the same length before", () => {
    const w = rangeWindow("last30", now)!;
    const p = previousWindow(w);
    expect(p.to).toEqual(w.from);
    expect(w.from.getTime() - p.from.getTime()).toBe(w.to.getTime() - w.from.getTime());
  });
});

describe("age buckets", () => {
  it("names a span per edge, with dates ahead first and the rest last", () => {
    expect(ageKeys([30, 60, 90])).toEqual(["ahead", "1-30", "31-60", "61-90", "over-90"]);
  });

  it("cuts each edge that many days before now", () => {
    const [cut] = ageCuts([30], at("2026-11-30T00:00:00Z"));
    expect(cut?.toISOString()).toBe("2026-10-31T00:00:00.000Z");
  });
});
