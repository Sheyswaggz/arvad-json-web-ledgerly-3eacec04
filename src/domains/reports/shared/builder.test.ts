import { describe, expect, it } from "vitest";
import { draftSearch, isDirty, mergeDraft, NO_FILTERS, NO_SPLIT, toggleFilter } from "./builder";
import { builderSearch } from "./search";
import { draft } from "./testing";

const saved = draft({ splitBy: "owner", filters: ["stage:won"] });

describe("the builder's draft in the URL", () => {
  it("keeps the saved report where the URL leaves a field at its default", () => {
    expect(mergeDraft(saved, builderSearch.parse({}))).toEqual(saved);
  });

  it("turns the URL's words for none into no split and no filters", () => {
    const merged = mergeDraft(
      saved,
      builderSearch.parse({ splitBy: NO_SPLIT, filters: NO_FILTERS, chart: "line" }),
    );
    expect(merged).toMatchObject({ splitBy: null, filters: [], chart: "line" });
  });

  it("writes only the changed fields, and reads them back to the same draft", () => {
    const next = { ...saved, groupBy: "created", splitBy: null, filters: [] };
    const search = draftSearch(saved, next);
    expect(search).toEqual({ groupBy: "created", splitBy: NO_SPLIT, filters: NO_FILTERS });
    expect(mergeDraft(saved, builderSearch.parse(search))).toEqual(next);
    expect(isDirty(saved, next)).toBe(true);
    expect(isDirty(saved, saved)).toBe(false);
  });

  it("adds and removes one filter value", () => {
    expect(toggleFilter(["stage:won"], "stage", "lost", true)).toEqual(["stage:won", "stage:lost"]);
    expect(toggleFilter(["stage:won", "stage:lost"], "stage", "won", false)).toEqual([
      "stage:lost",
    ]);
  });
});
