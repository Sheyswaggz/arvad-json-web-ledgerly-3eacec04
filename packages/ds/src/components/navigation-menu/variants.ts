// Generated from the recipe and the definition's choices; do not edit.
export const navigationMenuOptions = {
  "frame": ["overlay","inline"],
} as const;

export type NavigationMenuFrame = "overlay" | "inline";

export interface NavigationMenuVariantProps {
  /** overlay: an open panel floats over the page under the header; inline: an open panel pushes the content below it down (stacked mobile navigation, documentation). Default: overlay. */
  frame?: NavigationMenuFrame;
}

export const navigationMenuDefaults = {"frame":"overlay"} as const;

/** The root's class and data attributes for these variant props. */
export function navigationMenuAttributes(props: NavigationMenuVariantProps): Record<string, string> {
  return {
    className: "ds-navigation-menu",
    "data-frame": props.frame ?? navigationMenuDefaults.frame,
  };
}

/** Component-owned copy (English), from the recipe. */
export const navigationMenuCopy = {"label":"Main"} as const;

/** Slot class names. */
export const navigationMenuSlots = {"root":"ds-navigation-menu","list":"ds-navigation-menu-list","item":"ds-navigation-menu-item","disclosure":"ds-navigation-menu-disclosure","trigger":"ds-navigation-menu-trigger","chevron":"ds-navigation-menu-chevron","panel":"ds-navigation-menu-panel","panelInner":"ds-navigation-menu-panel-inner","group":"ds-navigation-menu-group","groupTitle":"ds-navigation-menu-group-title","groupList":"ds-navigation-menu-group-list","link":"ds-navigation-menu-link","linkLabel":"ds-navigation-menu-link-label","linkDescription":"ds-navigation-menu-link-description"} as const;
