// Generated from the recipe and the definition's choices; do not edit.
export const badgeOptions = {
  "kind": ["count","label","dot"],
  "tone": ["neutral","primary","danger","success","warning","info"],
  "emphasis": ["filled","tonal"],
} as const;

export type BadgeKind = "count" | "label" | "dot";
export type BadgeTone = "neutral" | "primary" | "danger" | "success" | "warning" | "info";
export type BadgeEmphasis = "filled" | "tonal";

export interface BadgeVariantProps {
  /** count: a number: unread messages, items in a cart; label: a one- or two-word status: New, Beta, Sale; dot: presence of something new, without a number. Default: count. */
  kind?: BadgeKind;
  /** neutral: counts with no urgency; primary: the brand colour: new content; danger: urgent counts and errors; success: complete, available, online; warning: needs attention soon; info: neutral notices. Default: danger. */
  tone?: BadgeTone;
  /** filled: a strong fill, for badges on icons and avatars; tonal: a tinted container, for badges beside text. Default: filled. */
  emphasis?: BadgeEmphasis;
}

export const badgeDefaults = {"kind":"count","tone":"danger","emphasis":"filled"} as const;

/** The root's class and data attributes for these variant props. */
export function badgeAttributes(props: BadgeVariantProps): Record<string, string> {
  return {
    className: "ds-badge",
    "data-kind": props.kind ?? badgeDefaults.kind,
    "data-tone": props.tone ?? badgeDefaults.tone,
    "data-emphasis": props.emphasis ?? badgeDefaults.emphasis,
  };
}

/** Component-owned copy (English), from the recipe. */
export const badgeCopy = {} as const;

/** Slot class names. */
export const badgeSlots = {"root":"ds-badge"} as const;
