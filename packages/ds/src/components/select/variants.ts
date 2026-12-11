// Generated from the recipe and the definition's choices; do not edit.
export const selectOptions = {
  "selection": ["fill-and-check"],
} as const;

export type SelectSelection = "fill-and-check";

export interface SelectVariantProps {
  /** fill-and-check: the selected option takes the fill and shows the check mark. Default: fill-and-check. */
  selection?: SelectSelection;
}

export const selectDefaults = {"selection":"fill-and-check"} as const;

/** The root's class and data attributes for these variant props. */
export function selectAttributes(props: SelectVariantProps): Record<string, string> {
  return {
    className: "ds-select",
    "data-selection": props.selection ?? selectDefaults.selection,
  };
}

/** Component-owned copy (English), from the recipe. */
export const selectCopy = {"placeholder":"Choose an option","loading":"Loading options"} as const;

/** Slot class names. */
export const selectSlots = {"root":"ds-select","list":"ds-select-list","option":"ds-select-option","check":"ds-select-check","optionText":"ds-select-option-text","optionDetail":"ds-select-option-detail"} as const;
