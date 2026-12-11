// Generated from the recipe and the definition's choices; do not edit.
export const splitViewOptions = {
  "showing": ["list","detail"],
} as const;

export type SplitViewShowing = "list" | "detail";

export interface SplitViewVariantProps {
  /** list: nothing is open: the list fills a phone screen; detail: an item is open: its detail fills a phone screen, with Back. Default: list. */
  showing?: SplitViewShowing;
}

export const splitViewDefaults = {"showing":"list"} as const;

/** The root's class and data attributes for these variant props. */
export function splitViewAttributes(props: SplitViewVariantProps): Record<string, string> {
  return {
    className: "ds-split-view",
    "data-showing": props.showing ?? splitViewDefaults.showing,
  };
}

/** Component-owned copy (English), from the recipe. */
export const splitViewCopy = {"back":"Back"} as const;

/** Slot class names. */
export const splitViewSlots = {"root":"ds-split-view","list":"ds-split-view-list","detail":"ds-split-view-detail","back":"ds-split-view-back"} as const;
