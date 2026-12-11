import type { ResolvedReport } from "./definition";
import { currencyOf, formatOf, formatValue, keyLabel, seriesLabel, type Translate } from "./labels";
import type { Outcome } from "./outcome";
import type { Frequency } from "./schedule";

/** The most rows a scheduled email lists; the report's page holds the rest. */
export const EMAIL_ROWS = 12;

/** A scheduled report's email: its subject and plain-text body, the figures as a short list. */
export function reportEmail(
  input: {
    /** The report's name. */
    name: string;
    frequency: Frequency;
    /** The report as it ran; null when it could not run. */
    report: ResolvedReport | null;
    outcome: Outcome;
  },
  /** `currency` is the fallback for a result that names none: the app's billing currency. */
  ctx: { t: Translate; currency: string; people: ReadonlyMap<string, string> },
): { subject: string; text: string } {
  const subject = ctx.t("reports.email.subject", {
    name: input.name,
    frequency: ctx.t(`reports.schedule.frequency.${input.frequency}`),
  });
  if (input.outcome.status !== "ok" || !input.report)
    return { subject, text: ctx.t("reports.email.unavailable", { name: input.name }) };
  const { report } = input;
  const { result } = input.outcome;
  const format = formatOf(report.measure);
  const money = { ...ctx, currency: currencyOf(result, ctx.currency) };
  const value = (v: number) => formatValue(v, format, money);
  const named = { ...ctx, labels: result.labels };
  const lines = [input.name, ""];
  if (result.total !== null)
    lines.push(
      ctx.t("reports.email.total", {
        measure: ctx.t(report.measure.label),
        value: value(result.total),
      }),
      "",
    );
  result.categories.slice(0, EMAIL_ROWS).forEach((c, i) => {
    const label = keyLabel(report.groupBy, c, { ...named, bucket: report.draft.bucket });
    const figures = result.series.map((s) =>
      result.series.length > 1
        ? `${seriesLabel(report, s.key, named)} ${value(s.values[i] ?? 0)}`
        : value(s.values[i] ?? 0),
    );
    lines.push(`${label}: ${figures.join(", ")}`);
  });
  if (result.categories.length > EMAIL_ROWS)
    lines.push(
      ctx.t("reports.email.more", { count: String(result.categories.length - EMAIL_ROWS) }),
    );
  if (!result.categories.length) lines.push(ctx.t("reports.email.empty"));
  return { subject, text: lines.join("\n") };
}
