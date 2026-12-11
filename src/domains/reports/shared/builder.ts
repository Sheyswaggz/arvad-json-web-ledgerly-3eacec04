import type { ReportDraft } from "./definition";
import type { BuilderSearch } from "./search";

// The builder keeps unsaved choices in the URL: a field at its default keeps the saved report's choice.

/** The words a search param uses for "no split" and "no filters", distinct from "keep the saved choice". */
export const NO_SPLIT = "none";
export const NO_FILTERS = "none";

/** The draft the builder shows: the saved report with the URL's changes over it. */
export function mergeDraft(saved: ReportDraft, search: BuilderSearch): ReportDraft {
  return {
    ...saved,
    ...(search.measure ? { measure: search.measure } : {}),
    ...(search.groupBy ? { groupBy: search.groupBy } : {}),
    ...(search.bucket ? { bucket: search.bucket } : {}),
    ...(search.splitBy ? { splitBy: search.splitBy === NO_SPLIT ? null : search.splitBy } : {}),
    ...(search.filters
      ? { filters: search.filters === NO_FILTERS ? [] : search.filters.split(",").filter(Boolean) }
      : {}),
    ...(search.range ? { range: search.range } : {}),
    ...(search.rangeOn ? { rangeOn: search.rangeOn } : {}),
    ...(search.chart ? { chart: search.chart } : {}),
    ...(search.sort ? { sort: search.sort } : {}),
  };
}

/** The search params that turn the saved report into the draft: only the fields that differ. */
export function draftSearch(saved: ReportDraft, draft: ReportDraft): Partial<BuilderSearch> {
  const out: Partial<BuilderSearch> = {};
  if (draft.measure !== saved.measure) out.measure = draft.measure;
  if (draft.groupBy !== saved.groupBy) out.groupBy = draft.groupBy;
  if (draft.bucket !== saved.bucket) out.bucket = draft.bucket;
  if (draft.splitBy !== saved.splitBy) out.splitBy = draft.splitBy ?? NO_SPLIT;
  if (draft.filters.join(",") !== saved.filters.join(","))
    out.filters = draft.filters.length ? draft.filters.join(",") : NO_FILTERS;
  if (draft.range !== saved.range) out.range = draft.range;
  if (draft.rangeOn !== saved.rangeOn && draft.rangeOn !== null) out.rangeOn = draft.rangeOn;
  if (draft.chart !== saved.chart) out.chart = draft.chart;
  if (draft.sort !== saved.sort) out.sort = draft.sort;
  return out;
}

/** Whether the draft differs from the saved report. */
export const isDirty = (saved: ReportDraft, draft: ReportDraft) =>
  Object.keys(draftSearch(saved, draft)).length > 0;

/** The filters with one value of one dimension added or removed. */
export function toggleFilter(
  filters: readonly string[],
  dimension: string,
  value: string,
  on: boolean,
): string[] {
  const f = `${dimension}:${value}`;
  const rest = filters.filter((x) => x !== f);
  return on ? [...rest, f] : rest;
}
