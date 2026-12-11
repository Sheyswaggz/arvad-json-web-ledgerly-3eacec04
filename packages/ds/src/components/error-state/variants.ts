// Generated from the recipe and the definition's choices; do not edit.
export const errorStateOptions = {
  "art": ["illustration"],
  "size": ["section","page"],
} as const;

export type ErrorStateArt = "illustration";
export type ErrorStateSize = "section" | "page";

export interface ErrorStateVariantProps {
  /** illustration: an illustration from the imagery pipeline above the title. Default: illustration. */
  art?: ErrorStateArt;
  /** section: a card, list or panel that failed to load; page: a whole page that failed (not found, server error, offline). Default: section. */
  size?: ErrorStateSize;
}

export const errorStateDefaults = {"art":"illustration","size":"section"} as const;

/** The root's class and data attributes for these variant props. */
export function errorStateAttributes(props: ErrorStateVariantProps): Record<string, string> {
  return {
    className: "ds-error-state",
    "data-art": props.art ?? errorStateDefaults.art,
    "data-size": props.size ?? errorStateDefaults.size,
  };
}

/** Component-owned copy (English), from the recipe. */
export const errorStateCopy = {"error.title":"Something went wrong","error.body":"We couldn't load this. Try again in a moment.","offline.title":"You're offline","offline.body":"Check your connection, then try again.","notFound.title":"Page not found","notFound.body":"The link may be broken, or the page may have moved.","forbidden.title":"You don't have access","forbidden.body":"Ask the owner for access, or sign in with another account."} as const;

/** Slot class names. */
export const errorStateSlots = {"root":"ds-error-state","art":"ds-error-state-art","illustration":"ds-error-state-illustration","icon":"ds-error-state-icon","title":"ds-error-state-title","body":"ds-error-state-body","detail":"ds-error-state-detail","actions":"ds-error-state-actions"} as const;
