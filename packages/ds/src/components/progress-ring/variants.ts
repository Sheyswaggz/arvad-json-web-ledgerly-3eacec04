// Generated from the recipe and the definition's choices; do not edit.
export const progressRingOptions = {
  "size": ["sm","md","lg"],
  "tone": ["primary","success","warning","danger"],
} as const;

export type ProgressRingSize = "sm" | "md" | "lg";
export type ProgressRingTone = "primary" | "success" | "warning" | "danger";

export interface ProgressRingVariantProps {
  /** sm: inline with text; no value inside; md: list rows and tiles; lg: a course or goal summary. Default: md. */
  size?: ProgressRingSize;
  /** primary: progress in the brand colour; success: a goal going well; warning: needs attention; danger: failing or overdue. Default: primary. */
  tone?: ProgressRingTone;
}

export const progressRingDefaults = {"size":"md","tone":"primary"} as const;

/** The root's class and data attributes for these variant props. */
export function progressRingAttributes(props: ProgressRingVariantProps): Record<string, string> {
  return {
    className: "ds-progress-ring",
    "data-size": props.size ?? progressRingDefaults.size,
    "data-tone": props.tone ?? progressRingDefaults.tone,
  };
}

/** Component-owned copy (English), from the recipe. */
export const progressRingCopy = {} as const;

/** Slot class names. */
export const progressRingSlots = {"root":"ds-progress-ring","svg":"ds-progress-ring-svg","track":"ds-progress-ring-track","arc":"ds-progress-ring-arc","value":"ds-progress-ring-value"} as const;
