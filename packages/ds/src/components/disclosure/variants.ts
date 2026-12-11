// Generated from the recipe and the definition's choices; do not edit.
export const disclosureOptions = {
  "appearance": ["plain","contained"],
} as const;

export type DisclosureAppearance = "plain" | "contained";

export interface DisclosureVariantProps {
  /** plain: no box: the trigger and panel sit on the surface; contained: a bordered box around the trigger and panel. Default: plain. */
  appearance?: DisclosureAppearance;
}

export const disclosureDefaults = {"appearance":"plain"} as const;

/** The root's class and data attributes for these variant props. */
export function disclosureAttributes(props: DisclosureVariantProps): Record<string, string> {
  return {
    className: "ds-disclosure",
    "data-appearance": props.appearance ?? disclosureDefaults.appearance,
  };
}

/** Component-owned copy (English), from the recipe. */
export const disclosureCopy = {} as const;

/** Slot class names. */
export const disclosureSlots = {"root":"ds-disclosure","heading":"ds-disclosure-heading","trigger":"ds-disclosure-trigger","title":"ds-disclosure-title","icon":"ds-disclosure-icon","panel":"ds-disclosure-panel"} as const;
