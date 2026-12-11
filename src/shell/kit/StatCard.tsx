import { Card, Skeleton, Stat, Text } from "@app/ds";
import { Sparkline } from "./Sparkline";

export interface Trend {
  value: number;
  previous: number | null;
  series: readonly { start: string; value: number }[];
}

/**
 * The change against the previous period as the design system's delta: its size (a percentage, or the figure in
 * the stat's own format when the previous period had none), direction and comparison. With `higherIsBetter` false
 * a rise reads as negative and a fall as positive.
 */
export function deltaOf(
  t: Trend,
  comparison: string,
  format: (n: number) => string = String,
  higherIsBetter = true,
) {
  if (t.previous === null) return undefined;
  const diff = t.value - t.previous;
  const direction = diff > 0 ? ("up" as const) : diff < 0 ? ("down" as const) : ("flat" as const);
  const size =
    t.previous === 0
      ? format(Math.abs(diff))
      : `${Math.round((Math.abs(diff) / t.previous) * 100)}%`;
  if (higherIsBetter) return { value: size, direction, comparison };
  const sentiment =
    direction === "up"
      ? ("negative" as const)
      : direction === "down"
        ? ("positive" as const)
        : ("neutral" as const);
  return { value: size, direction, comparison, sentiment };
}

/** A dashboard stat (ui-quality.md §5): label, value, the change in words and an icon, and the 12-period trend. */
export function StatCard({
  label,
  trend,
  comparison,
  format = (n) => n.toLocaleString(),
  href,
  history: expectHistory = true,
  loadingLabel,
  higherIsBetter = true,
}: {
  label: string;
  trend: Trend | undefined;
  comparison: string;
  format?: (n: number) => string;
  href?: string;
  /** While loading: whether the stat had history last time, so the change and trend lines hold places. */
  history?: boolean;
  /** What screen readers hear while the figure loads. */
  loadingLabel?: string;
  /** Whether a rise is good news; false draws a rising figure's change as negative. */
  higherIsBetter?: boolean;
}) {
  // The label is known before the figures, so it shows; the value and change hold their places in the design
  // system's loading stat, and the trend line below it when the stat had history last time.
  if (!trend)
    return (
      <Card>
        <Stat label={label} state="loading" loadingLabel={loadingLabel} />
        {expectHistory && <Skeleton shape="text" lines={1} className="shell-sparkline-skeleton" />}
      </Card>
    );
  const history = trend.value > 0 || trend.series.some((p) => p.value > 0);
  return (
    <Card href={href}>
      {/* With no history yet (a new workspace), the figure stands alone: no flat line, no change from nothing. */}
      <Stat
        label={label}
        value={format(trend.value)}
        delta={history ? deltaOf(trend, comparison, format, higherIsBetter) : undefined}
      />
      <Text tone="brand" role="caption">
        {history && <Sparkline values={trend.series.map((p) => p.value)} />}
      </Text>
    </Card>
  );
}
