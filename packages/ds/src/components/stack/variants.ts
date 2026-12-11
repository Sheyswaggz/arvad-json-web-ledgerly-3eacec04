// Generated from the recipe and the definition's choices; do not edit.
export const stackOptions = {
  "direction": ["column","row"],
  "gap": ["none","xs","sm","md","lg","xl"],
  "align": ["stretch","start","center","end","baseline"],
  "justify": ["start","center","end","between"],
  "wrap": ["nowrap","wrap"],
} as const;

export type StackDirection = "column" | "row";
export type StackGap = "none" | "xs" | "sm" | "md" | "lg" | "xl";
export type StackAlign = "stretch" | "start" | "center" | "end" | "baseline";
export type StackJustify = "start" | "center" | "end" | "between";
export type StackWrap = "nowrap" | "wrap";

export interface StackVariantProps {
  /** column: children stack top to bottom; row: children sit side by side in reading order. Default: column. */
  direction?: StackDirection;
  /** none: no gap; children touch; xs: the tightest gap, for an icon and its label; sm: related items: a label and its value; md: the default between items of one group; lg: between groups inside a section; xl: between sections of a page. Default: md. */
  gap?: StackGap;
  /** stretch: children fill the cross axis; start: children align to the start of the cross axis; center: children centre on the cross axis; end: children align to the end of the cross axis; baseline: children share a text baseline (rows of mixed type sizes). Default: stretch. */
  align?: StackAlign;
  /** start: children pack at the start; center: children pack in the centre; end: children pack at the end; between: the first and last children sit at the edges, the rest spread between. Default: start. */
  justify?: StackJustify;
  /** nowrap: children stay on one line; wrap: children wrap onto new lines when they run out of room. Default: nowrap. */
  wrap?: StackWrap;
}

export const stackDefaults = {"direction":"column","gap":"md","align":"stretch","justify":"start","wrap":"nowrap"} as const;

/** The root's class and data attributes for these variant props. */
export function stackAttributes(props: StackVariantProps): Record<string, string> {
  return {
    className: "ds-stack",
    "data-direction": props.direction ?? stackDefaults.direction,
    "data-gap": props.gap ?? stackDefaults.gap,
    "data-align": props.align ?? stackDefaults.align,
    "data-justify": props.justify ?? stackDefaults.justify,
    "data-wrap": props.wrap ?? stackDefaults.wrap,
  };
}

/** Component-owned copy (English), from the recipe. */
export const stackCopy = {} as const;

/** Slot class names. */
export const stackSlots = {"root":"ds-stack"} as const;
