// Generated from the recipe and the definition's choices; do not edit.
export const emptyStateOptions = {
  "art": ["illustration"],
  "size": ["section","page"],
} as const;

export type EmptyStateArt = "illustration";
export type EmptyStateSize = "section" | "page";

export interface EmptyStateVariantProps {
  /** illustration: an illustration from the imagery pipeline above the title. Default: illustration. */
  art?: EmptyStateArt;
  /** section: inside a card, list or panel; page: the main content of a whole page. Default: section. */
  size?: EmptyStateSize;
}

export const emptyStateDefaults = {"art":"illustration","size":"section"} as const;

/** The root's class and data attributes for these variant props. */
export function emptyStateAttributes(props: EmptyStateVariantProps): Record<string, string> {
  return {
    className: "ds-empty-state",
    "data-art": props.art ?? emptyStateDefaults.art,
    "data-size": props.size ?? emptyStateDefaults.size,
  };
}

/** Component-owned copy (English), from the recipe. */
export const emptyStateCopy = {} as const;

/** Slot class names. */
export const emptyStateSlots = {"root":"ds-empty-state","art":"ds-empty-state-art","illustration":"ds-empty-state-illustration","icon":"ds-empty-state-icon","title":"ds-empty-state-title","body":"ds-empty-state-body","actions":"ds-empty-state-actions"} as const;
