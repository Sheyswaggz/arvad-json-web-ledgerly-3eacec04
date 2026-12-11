// Generated from the recipe and the definition's choices; do not edit.
export const dividerOptions = {
  "orientation": ["horizontal","vertical"],
  "emphasis": ["subtle","default","strong"],
  "inset": ["none","start","both"],
} as const;

export type DividerOrientation = "horizontal" | "vertical";
export type DividerEmphasis = "subtle" | "default" | "strong";
export type DividerInset = "none" | "start" | "both";

export interface DividerVariantProps {
  /** horizontal: between stacked groups; vertical: between items in a row: toolbar groups, metadata. Default: horizontal. */
  orientation?: DividerOrientation;
  /** subtle: the default quiet hairline; default: a visible rule between distinct regions; strong: a heavy rule: totals and section ends. Default: subtle. */
  emphasis?: DividerEmphasis;
  /** none: edge to edge; start: starts after the row's leading inset (list rows with icons); both: inset on both sides. Default: none. */
  inset?: DividerInset;
}

export const dividerDefaults = {"orientation":"horizontal","emphasis":"subtle","inset":"none"} as const;

/** The root's class and data attributes for these variant props. */
export function dividerAttributes(props: DividerVariantProps): Record<string, string> {
  return {
    className: "ds-divider",
    "data-orientation": props.orientation ?? dividerDefaults.orientation,
    "data-emphasis": props.emphasis ?? dividerDefaults.emphasis,
    "data-inset": props.inset ?? dividerDefaults.inset,
  };
}

/** Component-owned copy (English), from the recipe. */
export const dividerCopy = {} as const;

/** Slot class names. */
export const dividerSlots = {"root":"ds-divider"} as const;
