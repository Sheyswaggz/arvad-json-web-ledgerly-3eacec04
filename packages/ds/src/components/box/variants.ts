// Generated from the recipe and the definition's choices; do not edit.
export const boxOptions = {
  "padding": ["none","sm","md","lg","xl"],
  "border": ["none","subtle","strong"],
  "corner": ["none","control","card"],
  "background": ["none","raised"],
} as const;

export type BoxPadding = "none" | "sm" | "md" | "lg" | "xl";
export type BoxBorder = "none" | "subtle" | "strong";
export type BoxCorner = "none" | "control" | "card";
export type BoxBackground = "none" | "raised";

export interface BoxVariantProps {
  /** none: no padding; sm: small padding; md: medium padding; lg: large padding; xl: extra-large padding. Default: none. */
  padding?: BoxPadding;
  /** none: no border; subtle: a hairline in the quiet border colour; strong: a hairline in the default border colour. Default: none. */
  border?: BoxBorder;
  /** none: square corners; control: a control's corner radius; card: a card's corner radius. Default: none. */
  corner?: BoxCorner;
  /** none: the colours around it; raised: the raised surface colour. Default: none. */
  background?: BoxBackground;
}

export const boxDefaults = {"padding":"none","border":"none","corner":"none","background":"none"} as const;

/** The root's class and data attributes for these variant props. */
export function boxAttributes(props: BoxVariantProps): Record<string, string> {
  return {
    className: "ds-box",
    "data-padding": props.padding ?? boxDefaults.padding,
    "data-border": props.border ?? boxDefaults.border,
    "data-corner": props.corner ?? boxDefaults.corner,
    "data-background": props.background ?? boxDefaults.background,
  };
}

/** Component-owned copy (English), from the recipe. */
export const boxCopy = {} as const;

/** Slot class names. */
export const boxSlots = {"root":"ds-box"} as const;
