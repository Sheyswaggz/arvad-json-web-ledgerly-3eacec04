// Generated from the recipe and the definition's choices; do not edit.
export const toggleButtonOptions = {
  "selection": ["fill-and-check"],
  "size": ["sm","md","lg"],
} as const;

export type ToggleButtonSelection = "fill-and-check";
export type ToggleButtonSize = "sm" | "md" | "lg";

export interface ToggleButtonVariantProps {
  /** fill-and-check: selected toggles take the fill and show the check mark. Default: fill-and-check. */
  selection?: ToggleButtonSelection;
  /** sm: toolbars and filter rows; md: the default; lg: beside large buttons and fields. Default: md. */
  size?: ToggleButtonSize;
}

export const toggleButtonDefaults = {"selection":"fill-and-check","size":"md"} as const;

/** The root's class and data attributes for these variant props. */
export function toggleButtonAttributes(props: ToggleButtonVariantProps): Record<string, string> {
  return {
    className: "ds-toggle-button",
    "data-selection": props.selection ?? toggleButtonDefaults.selection,
    "data-size": props.size ?? toggleButtonDefaults.size,
  };
}

/** Component-owned copy (English), from the recipe. */
export const toggleButtonCopy = {} as const;

/** Slot class names. */
export const toggleButtonSlots = {"root":"ds-toggle-button","check":"ds-toggle-button-check","icon":"ds-toggle-button-icon","label":"ds-toggle-button-label"} as const;
