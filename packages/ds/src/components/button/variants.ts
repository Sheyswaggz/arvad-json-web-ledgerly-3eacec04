// Generated from the recipe and the definition's choices; do not edit.
export const buttonOptions = {
  "emphasis": ["filled","outlined","text","danger"],
  "size": ["sm","md","lg"],
  "case": ["sentence"],
} as const;

export type ButtonEmphasis = "filled" | "outlined" | "text" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonCase = "sentence";

export interface ButtonVariantProps {
  /** filled: the main action on a surface; one per view; outlined: a secondary action with a visible boundary; text: a tertiary or inline action; danger: a destructive action. Default: filled. */
  emphasis?: ButtonEmphasis;
  /** sm: dense toolbars and tables; md: the default; lg: hero and marketing calls to action. Default: md. */
  size?: ButtonSize;
  /** sentence: labels as written. Default: sentence. */
  case?: ButtonCase;
}

export const buttonDefaults = {"emphasis":"filled","size":"md","case":"sentence"} as const;

/** The root's class and data attributes for these variant props. */
export function buttonAttributes(props: ButtonVariantProps): Record<string, string> {
  return {
    className: "ds-button",
    "data-emphasis": props.emphasis ?? buttonDefaults.emphasis,
    "data-size": props.size ?? buttonDefaults.size,
    "data-case": props.case ?? buttonDefaults.case,
  };
}

/** Component-owned copy (English), from the recipe. */
export const buttonCopy = {"pending":"Working"} as const;

/** Slot class names. */
export const buttonSlots = {"root":"ds-button","label":"ds-button-label","icon":"ds-button-icon","spinner":"ds-button-spinner"} as const;
