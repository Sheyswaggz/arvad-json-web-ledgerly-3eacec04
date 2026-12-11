// Generated from the recipe and the definition's choices; do not edit.
export const linkOptions = {
  "decoration": ["colored"],
  "context": ["standalone","inline"],
} as const;

export type LinkDecoration = "colored";
export type LinkContext = "standalone" | "inline";

export interface LinkVariantProps {
  /** colored: standalone links are coloured without an underline. Default: colored. */
  decoration?: LinkDecoration;
  /** standalone: a link on its own line or in a list: View all courses; inline: a link inside running text; always underlined. Default: standalone. */
  context?: LinkContext;
}

export const linkDefaults = {"decoration":"colored","context":"standalone"} as const;

/** The root's class and data attributes for these variant props. */
export function linkAttributes(props: LinkVariantProps): Record<string, string> {
  return {
    className: "ds-link",
    "data-decoration": props.decoration ?? linkDefaults.decoration,
    "data-context": props.context ?? linkDefaults.context,
  };
}

/** Component-owned copy (English), from the recipe. */
export const linkCopy = {"external":"(opens in a new tab)"} as const;

/** Slot class names. */
export const linkSlots = {"root":"ds-link","icon":"ds-link-icon"} as const;
