// Generated from the recipe and the definition's choices; do not edit.
export const menuOptions = {
  "selection": ["fill-and-check"],
} as const;

export type MenuSelection = "fill-and-check";

export interface MenuVariantProps {
  /** fill-and-check: a selected option gets a tinted fill and a check mark. Default: fill-and-check. */
  selection?: MenuSelection;
}

export const menuDefaults = {"selection":"fill-and-check"} as const;

/** The root's class and data attributes for these variant props. */
export function menuAttributes(props: MenuVariantProps): Record<string, string> {
  return {
    className: "ds-menu",
    "data-selection": props.selection ?? menuDefaults.selection,
  };
}

/** Component-owned copy (English), from the recipe. */
export const menuCopy = {} as const;

/** Slot class names. */
export const menuSlots = {"root":"ds-menu","list":"ds-menu-list","section":"ds-menu-section","header":"ds-menu-header","separator":"ds-menu-separator","item":"ds-menu-item","dangerItem":"ds-menu-danger-item","check":"ds-menu-check","icon":"ds-menu-icon","text":"ds-menu-text","label":"ds-menu-label","description":"ds-menu-description","shortcut":"ds-menu-shortcut","submenu":"ds-menu-submenu"} as const;
