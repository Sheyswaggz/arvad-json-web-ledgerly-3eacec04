// Generated from the recipe and the definition's choices; do not edit.
export const meterOptions = {
  "size": ["sm","md","lg"],
  "tone": ["primary","success","warning","danger"],
} as const;

export type MeterSize = "sm" | "md" | "lg";
export type MeterTone = "primary" | "success" | "warning" | "danger";

export interface MeterVariantProps {
  /** sm: inside cards and list rows; md: the default; lg: a page-level progress summary. Default: md. */
  size?: MeterSize;
  /** primary: a neutral amount in the brand colour; success: an amount in a good range; warning: an amount nearing its limit; danger: an amount at or over its limit. Default: primary. */
  tone?: MeterTone;
}

export const meterDefaults = {"size":"md","tone":"primary"} as const;

/** The root's class and data attributes for these variant props. */
export function meterAttributes(props: MeterVariantProps): Record<string, string> {
  return {
    className: "ds-meter",
    "data-size": props.size ?? meterDefaults.size,
    "data-tone": props.tone ?? meterDefaults.tone,
  };
}

/** Component-owned copy (English), from the recipe. */
export const meterCopy = {"loading":"Loading"} as const;

/** Slot class names. */
export const meterSlots = {"root":"ds-meter","header":"ds-meter-header","label":"ds-meter-label","value":"ds-meter-value","track":"ds-meter-track","fill":"ds-meter-fill","valuePlaceholder":"ds-meter-value-placeholder"} as const;
