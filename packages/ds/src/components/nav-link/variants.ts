// Generated from the recipe and the definition's choices; do not edit.
export const navLinkOptions = {
  "indicator": ["underline"],
  "size": ["sm","md"],
} as const;

export type NavLinkIndicator = "underline";
export type NavLinkSize = "sm" | "md";

export interface NavLinkVariantProps {
  /** underline: the current page gets an underline in the primary colour. Default: underline. */
  indicator?: NavLinkIndicator;
  /** sm: dense toolbars and footers; md: the default, site headers and side navigation. Default: md. */
  size?: NavLinkSize;
}

export const navLinkDefaults = {"indicator":"underline","size":"md"} as const;

/** The root's class and data attributes for these variant props. */
export function navLinkAttributes(props: NavLinkVariantProps): Record<string, string> {
  return {
    className: "ds-nav-link",
    "data-indicator": props.indicator ?? navLinkDefaults.indicator,
    "data-size": props.size ?? navLinkDefaults.size,
  };
}

/** Component-owned copy (English), from the recipe. */
export const navLinkCopy = {} as const;

/** Slot class names. */
export const navLinkSlots = {"root":"ds-nav-link","icon":"ds-nav-link-icon","label":"ds-nav-link-label","trailing":"ds-nav-link-trailing"} as const;
