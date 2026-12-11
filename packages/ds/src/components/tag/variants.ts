// Generated from the recipe and the definition's choices; do not edit.
export const tagOptions = {
  "appearance": ["tonal"],
  "size": ["sm","md"],
} as const;

export type TagAppearance = "tonal";
export type TagSize = "sm" | "md";

export interface TagVariantProps {
  /** tonal: tags on a tinted container. Default: tonal. */
  appearance?: TagAppearance;
  /** sm: dense filters and table cells; md: the default. Default: md. */
  size?: TagSize;
}

export const tagDefaults = {"appearance":"tonal","size":"md"} as const;

/** The root's class and data attributes for these variant props. */
export function tagAttributes(props: TagVariantProps): Record<string, string> {
  return {
    className: "ds-tag",
    "data-appearance": props.appearance ?? tagDefaults.appearance,
    "data-size": props.size ?? tagDefaults.size,
  };
}

/** Component-owned copy (English), from the recipe. */
export const tagCopy = {"remove":"Remove"} as const;

/** Slot class names. */
export const tagSlots = {"root":"ds-tag","label":"ds-tag-label","list":"ds-tag-list","description":"ds-tag-description","tag":"ds-tag-tag","check":"ds-tag-check","text":"ds-tag-text","remove":"ds-tag-remove"} as const;
