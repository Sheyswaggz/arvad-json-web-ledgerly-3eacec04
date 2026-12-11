import { describe, expect, it } from "vitest";
import { QUICK_ACTIONS_MAX, quickActionIds, splitQuickActions } from "./quick-actions";

const palette = [
  { actions: [{ id: "a.new" }, { id: "a.open" }] },
  { actions: [{ id: "b.new" }, { id: "b.export" }, { id: "b.import" }] },
];

describe("quickActionIds", () => {
  it("lists the top bar first, then the palette in section order, each action once", () => {
    expect(quickActionIds(["b.new"], palette, () => true, 10)).toEqual([
      "b.new",
      "a.new",
      "a.open",
      "b.export",
      "b.import",
    ]);
  });

  it("offers only what the person may run, at most the maximum", () => {
    expect(quickActionIds([], palette, (id) => id !== "a.open")).toEqual(
      ["a.new", "b.new", "b.export", "b.import"].slice(0, QUICK_ACTIONS_MAX),
    );
    expect(quickActionIds([], palette, () => false)).toEqual([]);
  });
});

describe("splitQuickActions", () => {
  it("leads the header with the first and rows the rest from two", () => {
    expect(splitQuickActions(["a", "b", "c"])).toEqual({ primary: "a", row: ["b", "c"] });
  });

  it("draws no row of one", () => {
    expect(splitQuickActions(["a", "b"])).toEqual({ primary: "a", row: [] });
    expect(splitQuickActions([])).toEqual({ primary: undefined, row: [] });
  });
});
