// Generated from the recipe and the definition's choices; do not edit.
export const listBoxOptions = {
  "selection": ["fill-and-check"],
  "leading-column": ["none","mark","icon"],
} as const;

export type ListBoxSelection = "fill-and-check";
export type ListBoxLeadingColumn = "none" | "mark" | "icon";

export interface ListBoxVariantProps {
  /** fill-and-check: selected options get both. Default: fill-and-check. */
  selection?: ListBoxSelection;
  /** none: options draw a leading icon only where they have one; mark: every option keeps a column for a small mark (a dot), shown or not; icon: every option keeps a column for an icon, shown or not. Default: none. */
  leadingColumn?: ListBoxLeadingColumn;
}

export const listBoxDefaults = {"selection":"fill-and-check","leadingColumn":"none"} as const;

/** The root's class and data attributes for these variant props. */
export function listBoxAttributes(props: ListBoxVariantProps): Record<string, string> {
  return {
    className: "ds-list-box",
    "data-selection": props.selection ?? listBoxDefaults.selection,
    "data-leading-column": props.leadingColumn ?? listBoxDefaults.leadingColumn,
  };
}

/** Component-owned copy (English), from the recipe. */
export const listBoxCopy = {"loading":"Loading options"} as const;

/** Slot class names. */
export const listBoxSlots = {"root":"ds-list-box","item":"ds-list-box-item","icon":"ds-list-box-icon","text":"ds-list-box-text","label":"ds-list-box-label","description":"ds-list-box-description","check":"ds-list-box-check"} as const;
