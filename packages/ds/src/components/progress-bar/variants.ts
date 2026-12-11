// Generated from the recipe and the definition's choices; do not edit.
export const progressBarOptions = {
  "size": ["sm","md","lg"],
  "tone": ["primary","success","warning","danger"],
} as const;

export type ProgressBarSize = "sm" | "md" | "lg";
export type ProgressBarTone = "primary" | "success" | "warning" | "danger";

export interface ProgressBarVariantProps {
  /** sm: inside cards and list rows; md: the default; lg: a page-level progress summary. Default: md. */
  size?: ProgressBarSize;
  /** primary: progress in the brand colour; success: progress toward a goal that is going well; warning: progress that needs attention; danger: progress that is failing or overdue. Default: primary. */
  tone?: ProgressBarTone;
}

export const progressBarDefaults = {"size":"md","tone":"primary"} as const;

/** The root's class and data attributes for these variant props. */
export function progressBarAttributes(props: ProgressBarVariantProps): Record<string, string> {
  return {
    className: "ds-progress-bar",
    "data-size": props.size ?? progressBarDefaults.size,
    "data-tone": props.tone ?? progressBarDefaults.tone,
  };
}

/** Component-owned copy (English), from the recipe. */
export const progressBarCopy = {} as const;

/** Slot class names. */
export const progressBarSlots = {"root":"ds-progress-bar","header":"ds-progress-bar-header","label":"ds-progress-bar-label","value":"ds-progress-bar-value","track":"ds-progress-bar-track","fill":"ds-progress-bar-fill","fillIndeterminate":"ds-progress-bar-fill-indeterminate"} as const;
