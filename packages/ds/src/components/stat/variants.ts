// Generated from the recipe and the definition's choices; do not edit.
export const statOptions = {
  "size": ["sm","md","lg"],
  "trend": ["positive","negative","neutral"],
  "align": ["start","center"],
} as const;

export type StatSize = "sm" | "md" | "lg";
export type StatTrend = "positive" | "negative" | "neutral";
export type StatAlign = "start" | "center";

export interface StatVariantProps {
  /** sm: dense dashboards and table summaries; md: the default KPI tile; lg: a hero figure. Default: md. */
  size?: StatSize;
  /** positive: the change is good (set from the delta's sentiment); negative: the change is bad (set from the delta's sentiment); neutral: no change, or a change with no judgement. Default: neutral. */
  trend?: StatTrend;
  /** start: aligned to the reading start; center: centred, for a single hero figure. Default: start. */
  align?: StatAlign;
}

export const statDefaults = {"size":"md","trend":"neutral","align":"start"} as const;

/** The root's class and data attributes for these variant props. */
export function statAttributes(props: StatVariantProps): Record<string, string> {
  return {
    className: "ds-stat",
    "data-size": props.size ?? statDefaults.size,
    "data-trend": props.trend ?? statDefaults.trend,
    "data-align": props.align ?? statDefaults.align,
  };
}

/** Component-owned copy (English), from the recipe. */
export const statCopy = {"up":"Up","down":"Down","flat":"No change","loading":"Loading figure"} as const;

/** Slot class names. */
export const statSlots = {"root":"ds-stat","label":"ds-stat-label","value":"ds-stat-value","delta":"ds-stat-delta","deltaIcon":"ds-stat-delta-icon","comparison":"ds-stat-comparison","description":"ds-stat-description","placeholder":"ds-stat-placeholder"} as const;
