// Generated from the recipe and the definition's choices; do not edit.
export const containerOptions = {
  "width": ["content","app","full"],
  "margin": ["page","none"],
  "spacing": ["none","inset","section"],
} as const;

export type ContainerWidth = "content" | "app" | "full";
export type ContainerMargin = "page" | "none";
export type ContainerSpacing = "none" | "inset" | "section";

export interface ContainerVariantProps {
  /** content: the reading width: articles, forms, course text; app: the app width: dashboards, catalogues, page headers; full: no maximum: full-bleed bands. Default: app. */
  width?: ContainerWidth;
  /** page: side margins that step up from compact to wide viewports; none: no side margins (full-bleed media). Default: page. */
  margin?: ContainerMargin;
  /** none: no vertical padding; inset: a slim strip's padding: a notice band under the header, its words on the page margins; section: the minimum section padding above and below. Default: none. */
  spacing?: ContainerSpacing;
}

export const containerDefaults = {"width":"app","margin":"page","spacing":"none"} as const;

/** The root's class and data attributes for these variant props. */
export function containerAttributes(props: ContainerVariantProps): Record<string, string> {
  return {
    className: "ds-container",
    "data-width": props.width ?? containerDefaults.width,
    "data-margin": props.margin ?? containerDefaults.margin,
    "data-spacing": props.spacing ?? containerDefaults.spacing,
  };
}

/** Component-owned copy (English), from the recipe. */
export const containerCopy = {} as const;

/** Slot class names. */
export const containerSlots = {"root":"ds-container"} as const;
