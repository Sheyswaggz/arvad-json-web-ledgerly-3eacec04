// Generated from the recipe and the definition's choices; do not edit.
export const loadingIndicatorOptions = {
  "size": ["sm","md","lg"],
  "layout": ["inline","stacked"],
} as const;

export type LoadingIndicatorSize = "sm" | "md" | "lg";
export type LoadingIndicatorLayout = "inline" | "stacked";

export interface LoadingIndicatorVariantProps {
  /** sm: inside a button, a field or a table cell; md: the default, inside a card or panel; lg: a whole page or a large region. Default: md. */
  size?: LoadingIndicatorSize;
  /** inline: the label sits beside the spinner; stacked: the label sits under the spinner, centred. Default: inline. */
  layout?: LoadingIndicatorLayout;
}

export const loadingIndicatorDefaults = {"size":"md","layout":"inline"} as const;

/** The root's class and data attributes for these variant props. */
export function loadingIndicatorAttributes(props: LoadingIndicatorVariantProps): Record<string, string> {
  return {
    className: "ds-loading-indicator",
    "data-size": props.size ?? loadingIndicatorDefaults.size,
    "data-layout": props.layout ?? loadingIndicatorDefaults.layout,
  };
}

/** Component-owned copy (English), from the recipe. */
export const loadingIndicatorCopy = {"label":"Loading"} as const;

/** Slot class names. */
export const loadingIndicatorSlots = {"root":"ds-loading-indicator","spinner":"ds-loading-indicator-spinner","label":"ds-loading-indicator-label"} as const;
