// Generated from the recipe and the definition's choices; do not edit.
export const cardOptions = {
  "appearance": ["outlined"],
  "layout": ["stacked","split"],
} as const;

export type CardAppearance = "outlined";
export type CardLayout = "stacked" | "split";

export interface CardVariantProps {
  /** outlined: a hairline border on the surface. Default: outlined. */
  appearance?: CardAppearance;
  /** stacked: media above the text; split: media beside the text, for wide list rows. Default: stacked. */
  layout?: CardLayout;
}

export const cardDefaults = {"appearance":"outlined","layout":"stacked"} as const;

/** The root's class and data attributes for these variant props. */
export function cardAttributes(props: CardVariantProps): Record<string, string> {
  return {
    className: "ds-card",
    "data-appearance": props.appearance ?? cardDefaults.appearance,
    "data-layout": props.layout ?? cardDefaults.layout,
  };
}

/** Component-owned copy (English), from the recipe. */
export const cardCopy = {"loading":"Loading content"} as const;

/** Slot class names. */
export const cardSlots = {"root":"ds-card","media":"ds-card-media","body":"ds-card-body","eyebrow":"ds-card-eyebrow","title":"ds-card-title","description":"ds-card-description","content":"ds-card-content","footer":"ds-card-footer"} as const;
