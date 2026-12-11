// Generated from the recipe and the definition's choices; do not edit.
export const buttonGroupOptions = {
  "orientation": ["horizontal","vertical"],
  "align": ["start","end","between"],
} as const;

export type ButtonGroupOrientation = "horizontal" | "vertical";
export type ButtonGroupAlign = "start" | "end" | "between";

export interface ButtonGroupVariantProps {
  /** horizontal: buttons in a row that wraps; vertical: full-width buttons in a column. Default: horizontal. */
  orientation?: ButtonGroupOrientation;
  /** start: aligned to the start: inline actions; end: aligned to the end: dialog and form footers; between: the first action at the start, the rest at the end. Default: start. */
  align?: ButtonGroupAlign;
}

export const buttonGroupDefaults = {"orientation":"horizontal","align":"start"} as const;

/** The root's class and data attributes for these variant props. */
export function buttonGroupAttributes(props: ButtonGroupVariantProps): Record<string, string> {
  return {
    className: "ds-button-group",
    "data-orientation": props.orientation ?? buttonGroupDefaults.orientation,
    "data-align": props.align ?? buttonGroupDefaults.align,
  };
}

/** Component-owned copy (English), from the recipe. */
export const buttonGroupCopy = {} as const;

/** Slot class names. */
export const buttonGroupSlots = {"root":"ds-button-group"} as const;
