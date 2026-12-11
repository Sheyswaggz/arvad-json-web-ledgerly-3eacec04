// Generated from the recipe and the definition's choices; do not edit.
export const surfaceOptions = {
  "surface": ["default","sunken","inverse","brand"],
  "padding": ["none","sm","md","lg","section"],
  "corner": ["none","card","dialog"],
} as const;

export type SurfaceSurface = "default" | "sunken" | "inverse" | "brand";
export type SurfacePadding = "none" | "sm" | "md" | "lg" | "section";
export type SurfaceCorner = "none" | "card" | "dialog";

export interface SurfaceVariantProps {
  /** default: the page surface (resets a nested region); sunken: a recessed well: code samples, filters, sidebars; inverse: the opposite mode: a dark band in a light page; brand: the primary colour as a surface: hero and promo bands. Default: sunken. */
  surface?: SurfaceSurface;
  /** none: no padding; sm: tight; md: the default panel padding; lg: roomy panels; section: a full-width page band. Default: md. */
  padding?: SurfacePadding;
  /** none: square: full-bleed bands; card: the card corner; dialog: the larger dialog corner, for feature panels. Default: card. */
  corner?: SurfaceCorner;
}

export const surfaceDefaults = {"surface":"sunken","padding":"md","corner":"card"} as const;

/** The root's class and data attributes for these variant props. */
export function surfaceAttributes(props: SurfaceVariantProps): Record<string, string> {
  return {
    className: "ds-surface",
    "data-surface": props.surface ?? surfaceDefaults.surface,
    "data-padding": props.padding ?? surfaceDefaults.padding,
    "data-corner": props.corner ?? surfaceDefaults.corner,
  };
}

/** Component-owned copy (English), from the recipe. */
export const surfaceCopy = {} as const;

/** Slot class names. */
export const surfaceSlots = {"root":"ds-surface"} as const;
