// Generated from the recipe and the definition's choices; do not edit.
export const accordionOptions = {
  "appearance": ["divided","contained"],
} as const;

export type AccordionAppearance = "divided" | "contained";

export interface AccordionVariantProps {
  /** divided: sections separated by hairlines (FAQs, settings); contained: each section in its own bordered box (syllabi, checkout steps). Default: divided. */
  appearance?: AccordionAppearance;
}

export const accordionDefaults = {"appearance":"divided"} as const;

/** The root's class and data attributes for these variant props. */
export function accordionAttributes(props: AccordionVariantProps): Record<string, string> {
  return {
    className: "ds-accordion",
    "data-appearance": props.appearance ?? accordionDefaults.appearance,
  };
}

/** Component-owned copy (English), from the recipe. */
export const accordionCopy = {} as const;

/** Slot class names. */
export const accordionSlots = {"root":"ds-accordion","item":"ds-accordion-item","heading":"ds-accordion-heading","trigger":"ds-accordion-trigger","title":"ds-accordion-title","icon":"ds-accordion-icon","panel":"ds-accordion-panel"} as const;
