import { describe, expect, it } from "vitest";
import { changeOf, NONE, OTHER, shapeResult, VALUE_SERIES } from "./result";
import { resolvedOf } from "./testing";

const totals = { total: null, previous: null };

describe("shapeResult", () => {
  it("lists every enum value in its declared order, zero-filled, with records without one last", () => {
    const r = shapeResult(
      resolvedOf(),
      [
        { group: "won", split: null, value: 3 },
        { group: null, split: null, value: 1 },
        { group: "lead", split: null, value: 5 },
      ],
      totals,
    );
    expect(r.categories).toEqual(["lead", "won", "lost", NONE]);
    expect(r.series).toEqual([{ key: VALUE_SERIES, values: [5, 3, 0, 1] }]);
  });

  it("fills every date bucket between the first and the last", () => {
    const r = shapeResult(
      resolvedOf({ groupBy: "created", bucket: "month" }),
      [
        { group: "2026-08-01", split: null, value: 2 },
        { group: "2026-11-01", split: null, value: 4 },
      ],
      totals,
    );
    expect(r.categories).toEqual(["2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01"]);
    expect(r.series[0]?.values).toEqual([2, 0, 0, 4]);
  });

  it("fills the counted period's buckets when the period is known", () => {
    const r = shapeResult(resolvedOf({ groupBy: "created", bucket: "month" }), [], totals, {
      first: "2026-09-01",
      last: "2026-11-30",
    });
    expect(r.categories).toEqual(["2026-09-01", "2026-10-01", "2026-11-01"]);
  });

  it("orders age buckets from not yet due to the oldest", () => {
    const r = shapeResult(
      resolvedOf({ groupBy: "aging" }),
      [{ group: "over-90", split: null, value: 7 }],
      totals,
    );
    expect(r.categories).toEqual(["ahead", "1-30", "31-60", "61-90", "over-90"]);
  });

  it("splits into one series per value, in the enum's order", () => {
    const r = shapeResult(
      resolvedOf({ groupBy: "owner", splitBy: "stage" }),
      [
        { group: "u1", split: "won", value: 2 },
        { group: "u1", split: "lead", value: 1 },
        { group: "u2", split: "won", value: 4 },
      ],
      totals,
    );
    expect(r.series.map((s) => s.key)).toEqual(["lead", "won"]);
    expect(r.series[1]?.values).toEqual([2, 4]);
  });

  it("folds split values past eight into other, adding counts", () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({
      group: "lead",
      split: `u${i}`,
      value: 10 - i,
    }));
    const r = shapeResult(resolvedOf({ splitBy: "owner" }), rows, totals);
    expect(r.series).toHaveLength(8);
    expect(r.series.at(-1)).toMatchObject({ key: OTHER });
    expect(r.series.at(-1)?.values[0]).toBe(3 + 2 + 1);
    expect(r.truncated).toBe(true);
  });

  it("keeps the largest folded figure for a mean rather than adding means", () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({
      group: "lead",
      split: `u${i}`,
      value: 10 - i,
    }));
    const r = shapeResult(resolvedOf({ splitBy: "owner", measure: "avg" }), rows, totals);
    expect(r.series.at(-1)?.values[0]).toBe(3);
  });

  it("sorts by figure when asked, never for dates", () => {
    const rows = [
      { group: "lead", split: null, value: 1 },
      { group: "won", split: null, value: 9 },
      { group: "lost", split: null, value: 4 },
    ];
    expect(shapeResult(resolvedOf({ sort: "valueDesc" }), rows, totals).categories).toEqual([
      "won",
      "lost",
      "lead",
    ]);
    expect(shapeResult(resolvedOf({ sort: "valueAsc" }), rows, totals).categories).toEqual([
      "lead",
      "lost",
      "won",
    ]);
  });

  it("keeps the 120 largest people", () => {
    const rows = Array.from({ length: 130 }, (_, i) => ({
      group: `u${String(i).padStart(3, "0")}`,
      split: null,
      value: i,
    }));
    const r = shapeResult(resolvedOf({ groupBy: "owner" }), rows, totals);
    expect(r.categories).toHaveLength(120);
    expect(r.categories).not.toContain("u000");
    expect(r.truncated).toBe(true);
  });

  it("answers with no series for a split report with no rows", () => {
    expect(shapeResult(resolvedOf({ splitBy: "owner" }), [], totals).series).toEqual([]);
  });
});

describe("changeOf", () => {
  it("states the change as a share with its direction", () => {
    expect(changeOf({ total: 15, previous: 10 })).toEqual({ share: 0.5, direction: "up" });
    expect(changeOf({ total: 5, previous: 10 })).toEqual({ share: 0.5, direction: "down" });
    expect(changeOf({ total: 0, previous: 0 })).toEqual({ share: 0, direction: "flat" });
  });

  it("has no change without a comparison or from zero to something", () => {
    expect(changeOf({ total: 4, previous: null })).toBeNull();
    expect(changeOf({ total: 4, previous: 0 })).toBeNull();
  });
});

describe("shapeResult over a reference", () => {
  const phases = {
    order: ["p2", "p1", "p3"],
    labels: { p1: "Proposal", p2: "Lead", p3: "Won" },
  };

  it("lists the named records in their own order, then Other, then records with none", () => {
    const r = shapeResult(
      resolvedOf({ groupBy: "phase" }),
      [
        { group: OTHER, split: null, value: 2 },
        { group: "p1", split: null, value: 3 },
        { group: null, split: null, value: 1 },
        { group: "p2", split: null, value: 4 },
      ],
      totals,
      undefined,
      { group: { ...phases, order: ["p2", "p1"] } },
    );
    expect(r.categories).toEqual(["p2", "p1", OTHER, NONE]);
    expect(r.series[0]?.values).toEqual([4, 3, 2, 1]);
    expect(r.labels).toEqual({ p1: "Proposal", p2: "Lead" });
  });

  it("lists every record of a dimension that asks for them, zero where nothing refers to one", () => {
    const r = shapeResult(
      resolvedOf({ groupBy: "region" }),
      [{ group: "r2", split: null, value: 5 }],
      totals,
      undefined,
      { group: { order: ["r1", "r2", "r3"], labels: { r1: "North", r2: "South", r3: "West" } } },
    );
    expect(r.categories).toEqual(["r1", "r2", "r3"]);
    expect(r.series[0]?.values).toEqual([0, 5, 0]);
    expect(r.labels).toEqual({ r1: "North", r2: "South", r3: "West" });
  });

  it("orders a split by the records' order, and names only the records it shows", () => {
    const r = shapeResult(
      resolvedOf({ groupBy: "stage", splitBy: "phase" }),
      [
        { group: "won", split: "p3", value: 9 },
        { group: "won", split: "p1", value: 1 },
        { group: "lead", split: "p2", value: 2 },
      ],
      totals,
      undefined,
      { split: phases },
    );
    expect(r.series.map((s) => s.key)).toEqual(["p2", "p1", "p3"]);
    expect(r.labels).toEqual(phases.labels);
  });

  it("names nothing for a dimension without references", () => {
    const r = shapeResult(resolvedOf(), [{ group: "won", split: null, value: 1 }], totals);
    expect(r.labels).toBeUndefined();
  });
});
