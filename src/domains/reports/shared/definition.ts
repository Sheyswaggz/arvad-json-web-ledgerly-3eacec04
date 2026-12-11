import { z } from "zod";
import { MAX_FILTERS } from "./limits";
import type { Problem } from "./outcome";

export { MAX_FILTERS };
import {
  BUCKETS,
  CHART_KINDS,
  GROUPABLE,
  RANGE_PRESETS,
  SORT_ORDERS,
  type Bucket,
  type ChartKind,
  type RangePreset,
  type ReportDimension,
  type ReportMeasure,
  type ReportSource,
  type SortOrder,
} from "./source";

// ============================================================================
// REPORT DEFINITIONS
//
// The choices a saved report holds, and the same choices as a draft the
// builder runs before saving. A definition is only meaningful against its
// source: `resolveDefinition` checks every id and filter value against the
// source and returns the measure and dimensions themselves, or the reason it
// cannot run. Client and server resolve through the same function.
// ============================================================================

/** Ids the builder writes: a dimension, a measure or a filter value. */
const KEY = /^[A-Za-z0-9_-]{1,40}$/;
/** `<dimension>:<value>`; a value is an enum value, `true` or `false`, or a person's id. */
const FILTER = /^[A-Za-z0-9_-]{1,40}:[A-Za-z0-9_.-]{1,64}$/;

export const reportDraft = z.strictObject({
  source: z.string().min(3).max(80).describe("The report source's id"),
  measure: z.string().regex(KEY).describe("The measure's id within the source"),
  groupBy: z.string().regex(KEY).describe("The dimension the report's rows are"),
  bucket: z.enum(BUCKETS as [Bucket, ...Bucket[]]).describe("How a date dimension groups"),
  splitBy: z
    .string()
    .regex(KEY)
    .nullable()
    .describe("A second dimension the figures split by; null for none"),
  filters: z
    .array(z.string().regex(FILTER))
    .max(MAX_FILTERS)
    .describe("Filters as <dimension>:<value>"),
  range: z.enum(RANGE_PRESETS as [RangePreset, ...RangePreset[]]).describe("The period counted"),
  rangeOn: z
    .string()
    .regex(KEY)
    .nullable()
    .describe("The date dimension the period applies to; null for none"),
  chart: z.enum(CHART_KINDS as [ChartKind, ...ChartKind[]]).describe("How the result draws"),
  sort: z.enum(SORT_ORDERS as [SortOrder, ...SortOrder[]]).describe("The rows' order"),
});
export type ReportDraft = z.infer<typeof reportDraft>;

/** A definition checked against its source, with the parts it names. */
export interface ResolvedReport {
  /** The source the report reads. */
  source: ReportSource;
  /** The measure each figure is. */
  measure: ReportMeasure;
  /** The dimension the rows are. */
  groupBy: ReportDimension;
  /** The dimension the figures split by, if any. */
  splitBy: ReportDimension | null;
  /** Filters grouped by dimension: each dimension keeps rows with any of its values. */
  filters: { dimension: ReportDimension; values: string[] }[];
  /** The date dimension the period applies to; null when the period is all time. */
  rangeOn: ReportDimension | null;
  /** The draft as given. */
  draft: ReportDraft;
}

export type Resolution = { ok: true; report: ResolvedReport } | { ok: false; problem: Problem };

/** Parses a filter into its dimension and value; null when it has no colon. */
export function parseFilter(filter: string): { dimension: string; value: string } | null {
  const at = filter.indexOf(":");
  return at > 0 ? { dimension: filter.slice(0, at), value: filter.slice(at + 1) } : null;
}

/** Whether a value can be one of the dimension's: a declared enum value, a boolean, or any id for a person. */
function valueFits(d: ReportDimension, value: string): boolean {
  if (d.kind === "enum") return Object.hasOwn(d.values, value);
  if (d.kind === "boolean") return value === "true" || value === "false";
  return d.kind === "person";
}

/** The draft against its source: the parts it names, or the first reason it cannot run. */
export function resolveDefinition(
  draft: ReportDraft,
  source: ReportSource | undefined,
): Resolution {
  const fail = (problem: Problem): Resolution => ({ ok: false, problem });
  if (!source || source.id !== draft.source) return fail("unknown-source");
  const measure = source.measures.find((m) => m.id === draft.measure);
  if (!measure) return fail("unknown-measure");
  const dim = (id: string) => source.dimensions.find((d) => d.id === id);
  const groupBy = dim(draft.groupBy);
  if (!groupBy || !GROUPABLE[groupBy.kind].groupBy) return fail("unknown-group");
  let splitBy: ReportDimension | null = null;
  if (draft.splitBy !== null) {
    const found = dim(draft.splitBy);
    if (!found || !GROUPABLE[found.kind].splitBy || found.id === groupBy.id)
      return fail("unknown-split");
    splitBy = found;
  }
  let rangeOn: ReportDimension | null = null;
  if (draft.range !== "all") {
    const found = draft.rangeOn === null ? undefined : dim(draft.rangeOn);
    if (found?.kind !== "date") return fail("unknown-range");
    rangeOn = found;
  }
  const grouped = new Map<string, { dimension: ReportDimension; values: string[] }>();
  for (const f of draft.filters) {
    const parsed = parseFilter(f);
    const d = parsed ? dim(parsed.dimension) : undefined;
    if (!parsed || !d || !GROUPABLE[d.kind].filter || !valueFits(d, parsed.value))
      return fail("unknown-filter");
    const entry = grouped.get(d.id) ?? { dimension: d, values: [] };
    if (!entry.values.includes(parsed.value)) entry.values.push(parsed.value);
    grouped.set(d.id, entry);
  }
  return {
    ok: true,
    report: {
      source,
      measure,
      groupBy,
      splitBy,
      filters: [...grouped.values()],
      rangeOn,
      draft,
    },
  };
}

/** A saved report's columns as a draft: what the run and the builder start from. */
export function draftOf(row: {
  source: string;
  measure: string;
  groupBy: string;
  bucket: string;
  splitBy: string | null;
  filters: readonly string[];
  range: string;
  rangeOn: string | null;
  chart: string;
  sort: string;
}): ReportDraft | null {
  // Only the definition's fields: a row carries its name, owner and timestamps besides.
  const parsed = reportDraft.safeParse({
    source: row.source,
    measure: row.measure,
    groupBy: row.groupBy,
    bucket: row.bucket,
    splitBy: row.splitBy,
    filters: [...row.filters],
    range: row.range,
    rangeOn: row.rangeOn,
    chart: row.chart,
    sort: row.sort,
  });
  return parsed.success ? parsed.data : null;
}

/** A blank report on a source: its first measure, its first groupable dimension, all time; null for a source with neither. */
export function blankDraft(source: ReportSource): ReportDraft | null {
  const group = source.dimensions.find((d) => GROUPABLE[d.kind].groupBy);
  const measure = source.measures[0];
  if (!group || !measure) return null;
  return {
    source: source.id,
    measure: measure.id,
    groupBy: group.id,
    bucket: "month",
    splitBy: null,
    filters: [],
    range: "all",
    rangeOn: null,
    chart: group.kind === "date" ? "line" : "bar",
    sort: "natural",
  };
}
