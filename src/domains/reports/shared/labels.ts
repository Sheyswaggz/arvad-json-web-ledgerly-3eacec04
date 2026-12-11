import type { MessageKey } from "../../../shell/api/client";
import type { ResolvedReport } from "./definition";
import { NONE, OTHER, VALUE_SERIES } from "./result";
import type { Bucket, MeasureFormat, ReportDimension, ReportMeasure } from "./source";

// What a result's keys and figures read as, for the chart, the table, the CSV and the email alike. The caller
// passes its own translator: `t` in the browser, the app's English copy on the server.

export type Translate = (key: MessageKey, params?: Record<string, string>) => string;

/** What a key's label reads from besides the copy: people's names, and the referenced records' names a run sent. */
export interface LabelContext {
  t: Translate;
  people: ReadonlyMap<string, string>;
  /** The run's names of referenced records (`ReportResult.labels`). */
  labels?: Readonly<Record<string, string>>;
  locale?: string;
}

const UTC = "UTC";
const dateFormats: Record<Bucket, Intl.DateTimeFormatOptions> = {
  day: { day: "numeric", month: "short", timeZone: UTC },
  week: { day: "numeric", month: "short", timeZone: UTC },
  month: { month: "short", year: "numeric", timeZone: UTC },
  quarter: { year: "numeric", timeZone: UTC },
  year: { year: "numeric", timeZone: UTC },
};

/** A date bucket's name, short enough for a chart axis: "15 Oct" (a day, or the Monday of a week), "Oct 2026", "Q4 2026". */
export function bucketLabel(key: string, bucket: Bucket, t: Translate, locale = "en-GB"): string {
  const date = new Date(`${key}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return key;
  const text = new Intl.DateTimeFormat(locale, dateFormats[bucket]).format(date);
  if (bucket === "quarter")
    return t("reports.bucket.quarterOf", {
      quarter: String(Math.floor(date.getUTCMonth() / 3) + 1),
      year: text,
    });
  return text;
}

/** An age bucket's name: "Not due yet", "1–30 days", "Over 90 days". */
export function ageLabel(key: string, t: Translate): string {
  if (key === "ahead") return t("reports.age.ahead");
  const over = /^over-(\d+)$/.exec(key);
  if (over) return t("reports.age.over", { days: over[1] ?? "" });
  const span = /^(\d+)-(\d+)$/.exec(key);
  return span ? t("reports.age.span", { from: span[1] ?? "", to: span[2] ?? "" }) : key;
}

/** One key of a dimension as people read it. */
export function keyLabel(
  d: ReportDimension,
  key: string,
  ctx: LabelContext & { bucket: Bucket },
): string {
  if (key === NONE)
    return ctx.t(d.kind === "person" ? "reports.value.nobody" : "reports.value.none");
  if (key === OTHER) return ctx.t("reports.value.other");
  switch (d.kind) {
    case "enum": {
      const label = d.values[key];
      return label ? ctx.t(label) : key;
    }
    case "boolean":
      return ctx.t(key === "true" ? d.yes : d.no);
    case "person":
      return ctx.people.get(key) ?? ctx.t("reports.value.formerMember");
    case "date":
      return bucketLabel(key, ctx.bucket, ctx.t, ctx.locale);
    case "age":
      return ageLabel(key, ctx.t);
    case "ref":
      // The server names every readable record it groups by; anything else it already folded into Other.
      return ctx.labels && Object.hasOwn(ctx.labels, key)
        ? (ctx.labels[key] ?? key)
        : ctx.t("reports.value.other");
  }
}

/** A series' name: the measure without a split, else the split's value. */
export function seriesLabel(report: ResolvedReport, key: string, ctx: LabelContext): string {
  if (key === VALUE_SERIES || !report.splitBy) return ctx.t(report.measure.label);
  return keyLabel(report.splitBy, key, { ...ctx, bucket: report.draft.bucket });
}

/** The format a measure's figures take. */
export const formatOf = (m: ReportMeasure): MeasureFormat =>
  m.op === "count" ? "number" : m.format;

/** The currency a result's money is in: the one the run counted in, else the given one (the app's billing currency). */
export const currencyOf = (
  result: { money?: { currency: string } } | null | undefined,
  fallback: string,
) => result?.money?.currency ?? fallback;

/** A figure as text: grouped digits, the currency, or a duration with its unit. */
export function formatValue(
  value: number,
  format: MeasureFormat,
  ctx: { t: Translate; currency: string; locale?: string },
): string {
  const locale = ctx.locale ?? "en-US";
  const digits = Number.isInteger(value) ? 0 : 1;
  const plain = new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value);
  switch (format) {
    case "number":
      return plain;
    case "money":
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: ctx.currency,
        maximumFractionDigits: 0,
      }).format(value);
    case "minutes":
      return ctx.t("reports.unit.minutes", { value: plain });
    case "hours":
      return ctx.t("reports.unit.hours", { value: plain });
    case "days":
      return ctx.t("reports.unit.days", { value: plain });
  }
}

/** The result as rows of text and numbers: a header, then one row per category, figures unformatted for a spreadsheet. */
export function resultTable(
  report: ResolvedReport,
  result: {
    categories: string[];
    series: { key: string; values: number[] }[];
    labels?: Record<string, string>;
  },
  base: LabelContext,
): (string | number)[][] {
  const ctx = { ...base, labels: result.labels ?? base.labels };
  const header = [
    ctx.t(report.groupBy.label),
    ...result.series.map((s) => seriesLabel(report, s.key, ctx)),
  ];
  return [
    header,
    ...result.categories.map((c, i) => [
      keyLabel(report.groupBy, c, { ...ctx, bucket: report.draft.bucket }),
      ...result.series.map((s) => round(s.values[i] ?? 0)),
    ]),
  ];
}

/** Figures keep two decimals at most, so a mean reads 4.33, not 4.333333. */
export const round = (v: number) => Math.round(v * 100) / 100;
