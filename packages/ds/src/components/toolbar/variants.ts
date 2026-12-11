// Generated from the recipe and the definition's choices; do not edit.
export const toolbarOptions = {
  "orientation": ["horizontal","vertical"],
} as const;

export type ToolbarOrientation = "horizontal" | "vertical";

export interface ToolbarVariantProps {
  /** horizontal: controls in a row (arrow left and right); vertical: controls in a column (arrow up and down). Default: horizontal. */
  orientation?: ToolbarOrientation;
}

export const toolbarDefaults = {"orientation":"horizontal"} as const;

/** The root's class and data attributes for these variant props. */
export function toolbarAttributes(props: ToolbarVariantProps): Record<string, string> {
  return {
    className: "ds-toolbar",
    "data-orientation": props.orientation ?? toolbarDefaults.orientation,
  };
}

/** Component-owned copy (English), from the recipe. */
export const toolbarCopy = {} as const;

/** Slot class names. */
export const toolbarSlots = {"root":"ds-toolbar","separator":"ds-toolbar-separator"} as const;
