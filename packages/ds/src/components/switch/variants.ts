// Generated from the recipe and the definition's choices; do not edit.
export const switchOptions = {
  "layout": ["leading","trailing"],
} as const;

export type SwitchLayout = "leading" | "trailing";

export interface SwitchVariantProps {
  /** leading: the switch before its label, inline; trailing: the label first and the switch at the row's end: settings lists. Default: leading. */
  layout?: SwitchLayout;
}

export const switchDefaults = {"layout":"leading"} as const;

/** The root's class and data attributes for these variant props. */
export function switchAttributes(props: SwitchVariantProps): Record<string, string> {
  return {
    className: "ds-switch",
    "data-layout": props.layout ?? switchDefaults.layout,
  };
}

/** Component-owned copy (English), from the recipe. */
export const switchCopy = {} as const;

/** Slot class names. */
export const switchSlots = {"root":"ds-switch","track":"ds-switch-track","thumb":"ds-switch-thumb","label":"ds-switch-label"} as const;
