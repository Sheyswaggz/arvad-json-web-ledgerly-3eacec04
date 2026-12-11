// Generated from the recipe and the definition's choices; do not edit.
export const propertyListOptions = {
} as const;


export interface PropertyListVariantProps {
}

export const propertyListDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function propertyListAttributes(props: PropertyListVariantProps): Record<string, string> {
  return {
    className: "ds-property-list",
  };
}

/** Component-owned copy (English), from the recipe. */
export const propertyListCopy = {"add":"Add","addTo":"Add to {label}","remove":"Remove","choose":"None"} as const;

/** Slot class names. */
export const propertyListSlots = {"root":"ds-property-list","row":"ds-property-list-row","label":"ds-property-list-label","value":"ds-property-list-value","text":"ds-property-list-text","trigger":"ds-property-list-trigger","triggerValue":"ds-property-list-trigger-value","placeholder":"ds-property-list-placeholder","chevron":"ds-property-list-chevron","tags":"ds-property-list-tags","input":"ds-property-list-input"} as const;
