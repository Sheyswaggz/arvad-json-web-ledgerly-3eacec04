import type { ResolvedReport } from "./definition";
import { MAX_CATEGORIES, MAX_SERIES } from "./limits";
import { ageKeys, bucketKeys } from "./ranges";

export { MAX_CATEGORIES, MAX_SERIES };

// ============================================================================
// RESULTS
//
// The server's grouped rows become one result the chart, the table, the CSV
// and the email all read: the categories in order (every enum value and every
// period, filled with zero, so a stage with no deals still shows), up to eight
// series (the chart's limit; more fold into "other"), and the totals.
// ============================================================================

/** The key of rows whose dimension is empty: no owner, no date. */
export const NONE = "~none";
/** The key of the series that holds every split value past the chart's eight. */
export const OTHER = "~other";

/** One grouped row from the database: the group's key, the split's key, the figure. */
export interface GroupedRow {
  /** The row dimension's value, or null when the record has none. */
  group: string | null;
  /** The split dimension's value; null without a split or when the record has none. */
  split: string | null;
  /** The measure over the group; null when nothing in it has a value (a mean over no rows). */
  value: number | null;
}

export interface ReportResult {
  /** Category keys in display order: enum values, bucket starts, age spans, person ids, NONE. */
  categories: string[];
  /** One series per split value (one, keyed "value", without a split), values in the categories' order. */
  series: { key: string; values: number[] }[];
  /** The measure over every counted row; null when no row had a value. */
  total: number | null;
  /** The measure over the period before, when the report counts a period; else null. */
  previous: number | null;
  /** Whether categories or series were cut to the limits. */
  truncated: boolean;
  /** The names of the referenced records among the categories and series keys, for a ref dimension. */
  labels?: Record<string, string>;
  /** For a money measure: the currency the figures are in, and how many rows in other currencies they leave out. */
  money?: { currency: string; excluded: number };
}

/** A ref dimension's records as one run read them: their keys in the records' own order, each with its name. */
export interface RefRecords {
  /** Keys of the readable referenced records, in order. */
  order: string[];
  /** Each key's name. */
  labels: Record<string, string>;
}

/** The key of the only series of a report without a split. */
export const VALUE_SERIES = "value";

/** A dimension's keys in their natural order, given the keys present. */
function naturalOrder(
  report: ResolvedReport,
  present: string[],
  span?: { first: string; last: string },
  refs?: RefRecords,
): string[] {
  const d = report.groupBy;
  const tail = present.includes(NONE) ? [NONE] : [];
  switch (d.kind) {
    case "enum":
      return [
        ...Object.keys(d.values),
        ...present.filter((k) => k !== NONE && !Object.hasOwn(d.values, k)).sort(),
        ...tail,
      ];
    case "boolean":
      return ["true", "false", ...tail];
    case "age":
      return [...ageKeys(d.edges), ...tail];
    case "date": {
      const dates = present.filter((k) => k !== NONE).sort();
      const first = span?.first ?? dates[0];
      const last = span?.last ?? dates.at(-1);
      return [...(first && last ? bucketKeys(first, last, report.draft.bucket) : []), ...tail];
    }
    case "person":
      return [...present.filter((k) => k !== NONE).sort(), ...tail];
    case "ref":
      return refOrder(refs, present, d.every === true);
  }
}

/** A ref dimension's keys: its records in their order (every one, or those present), unnamed ones, Other, none. */
function refOrder(
  refs: RefRecords | undefined,
  present: readonly string[],
  every: boolean,
): string[] {
  const order = refs?.order ?? [];
  const known = new Set(order);
  return [
    ...(every ? order : order.filter((k) => present.includes(k))),
    ...present.filter((k) => k !== NONE && k !== OTHER && !known.has(k)).sort(),
    ...(present.includes(OTHER) ? [OTHER] : []),
    ...(present.includes(NONE) ? [NONE] : []),
  ];
}

/** Shapes grouped rows into the result: ordered and zero-filled categories, capped series, the chosen sort. */
export function shapeResult(
  report: ResolvedReport,
  rows: readonly GroupedRow[],
  totals: { total: number | null; previous: number | null },
  /** For a date dimension: the first and last days to fill buckets between (the counted period), when known. */
  span?: { first: string; last: string },
  /** For a ref dimension: the referenced records the run read, for the rows and for the split. */
  refs: { group?: RefRecords; split?: RefRecords } = {},
): ReportResult {
  const key = (v: string | null) => v ?? NONE;
  const present = [...new Set(rows.map((r) => key(r.group)))];
  let categories = naturalOrder(report, present, span, refs.group);
  // Series: each split value, the largest first, past the cap folded into one.
  const splitTotals = new Map<string, number>();
  for (const r of rows) {
    const s = report.splitBy ? key(r.split) : VALUE_SERIES;
    splitTotals.set(s, (splitTotals.get(s) ?? 0) + (r.value ?? 0));
  }
  let splitKeys = [...splitTotals.keys()];
  if (report.splitBy?.kind === "enum") {
    const order = Object.keys(report.splitBy.values);
    splitKeys.sort((a, b) => rank(order, a) - rank(order, b));
  } else if (report.splitBy?.kind === "ref") {
    const order = refOrder(refs.split, splitKeys, false);
    splitKeys.sort((a, b) => rank(order, a) - rank(order, b));
  } else if (report.splitBy)
    splitKeys.sort(
      (a, b) => (splitTotals.get(b) ?? 0) - (splitTotals.get(a) ?? 0) || a.localeCompare(b),
    );
  if (!splitKeys.length && !report.splitBy) splitKeys = [VALUE_SERIES];
  let truncated = false;
  const kept = new Set(
    splitKeys.slice(0, splitKeys.length > MAX_SERIES ? MAX_SERIES - 1 : MAX_SERIES),
  );
  if (splitKeys.length > MAX_SERIES) truncated = true;
  const seriesOf = (s: string) => (kept.has(s) ? s : OTHER);
  const additive = report.measure.op === "count" || report.measure.op === "sum";
  const cells = new Map<string, number>();
  for (const r of rows) {
    const cell = `${key(r.group)}\u0000${report.splitBy ? seriesOf(key(r.split)) : VALUE_SERIES}`;
    const v = r.value ?? 0;
    // Only counts and sums add up; a folded mean keeps the largest value it holds.
    const before = cells.get(cell);
    cells.set(cell, before === undefined ? v : additive ? before + v : Math.max(before, v));
  }
  const seriesKeys = [...kept, ...(truncated ? [OTHER] : [])];
  const categoryTotal = (c: string) =>
    seriesKeys.reduce((sum, s) => sum + (cells.get(`${c}\u0000${s}`) ?? 0), 0);
  if (report.draft.sort !== "natural" && report.groupBy.kind !== "date") {
    const direction = report.draft.sort === "valueDesc" ? -1 : 1;
    categories = [...categories].sort(
      (a, b) =>
        direction * (categoryTotal(a) - categoryTotal(b)) ||
        rank(categories, a) - rank(categories, b),
    );
  }
  const named = report.groupBy.kind === "person" || report.groupBy.kind === "ref";
  if (named && categories.length > MAX_CATEGORIES) {
    const largest = new Set(
      [...categories].sort((a, b) => categoryTotal(b) - categoryTotal(a)).slice(0, MAX_CATEGORIES),
    );
    categories = categories.filter((c) => largest.has(c));
    truncated = true;
  } else if (categories.length > MAX_CATEGORIES) {
    categories = categories.slice(-MAX_CATEGORIES);
    truncated = true;
  }
  const names = { ...refs.split?.labels, ...refs.group?.labels };
  const labelled = [...categories, ...seriesKeys].filter((k) => Object.hasOwn(names, k));
  return {
    categories,
    series: seriesKeys.map((s) => ({
      key: s,
      values: categories.map((c) => cells.get(`${c}\u0000${s}`) ?? 0),
    })),
    total: totals.total,
    previous: totals.previous,
    truncated,
    ...(labelled.length
      ? { labels: Object.fromEntries(labelled.map((k) => [k, names[k] ?? ""])) }
      : {}),
  };
}

const rank = (order: readonly string[], key: string) => {
  const i = order.indexOf(key);
  return i < 0 ? order.length : i;
};

/** The change from the previous period: its size as a share and its direction; null without a comparison. */
export function changeOf(
  result: Pick<ReportResult, "total" | "previous">,
): { share: number; direction: "up" | "down" | "flat" } | null {
  if (result.total === null || result.previous === null) return null;
  if (result.previous === 0) return result.total === 0 ? { share: 0, direction: "flat" } : null;
  const share = (result.total - result.previous) / Math.abs(result.previous);
  return {
    share: Math.abs(share),
    direction: share > 0.0005 ? "up" : share < -0.0005 ? "down" : "flat",
  };
}
