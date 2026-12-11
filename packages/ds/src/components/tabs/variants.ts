// Generated from the recipe and the definition's choices; do not edit.
export const tabsOptions = {
  "style": ["underline"],
} as const;

export type TabsStyle = "underline";

export interface TabsVariantProps {
  /** underline: an underline under the selected tab, on a full-width line. Default: underline. */
  style?: TabsStyle;
}

export const tabsDefaults = {"style":"underline"} as const;

/** The root's class and data attributes for these variant props. */
export function tabsAttributes(props: TabsVariantProps): Record<string, string> {
  return {
    className: "ds-tabs",
    "data-style": props.style ?? tabsDefaults.style,
  };
}

/** Component-owned copy (English), from the recipe. */
export const tabsCopy = {} as const;

/** Slot class names. */
export const tabsSlots = {"root":"ds-tabs","list":"ds-tabs-list","tab":"ds-tabs-tab","icon":"ds-tabs-icon","panel":"ds-tabs-panel"} as const;
