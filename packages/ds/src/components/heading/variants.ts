// Generated from the recipe and the definition's choices; do not edit.
export const headingOptions = {
  "role": ["display.lg","display.md","display.sm","headline.lg","headline.md","headline.sm","title.lg","title.md","title.sm"],
  "tone": ["primary","secondary","brand"],
} as const;

export type HeadingRole = "display.lg" | "display.md" | "display.sm" | "headline.lg" | "headline.md" | "headline.sm" | "title.lg" | "title.md" | "title.sm";
export type HeadingTone = "primary" | "secondary" | "brand";

export interface HeadingVariantProps {
  /** display.lg: the largest hero heading; display.md: a hero heading; display.sm: a short hero heading; headline.lg: the page title; headline.md: section headings; headline.sm: subsection headings; title.lg: card, dialog and panel headings; title.md: list group headings; title.sm: the smallest heading. Default: headline.md. */
  role?: HeadingRole;
  /** primary: the main text colour; secondary: a quieter heading for a supporting group; brand: the primary colour, for marketing headings. Default: primary. */
  tone?: HeadingTone;
}

export const headingDefaults = {"role":"headline.md","tone":"primary"} as const;

/** The root's class and data attributes for these variant props. */
export function headingAttributes(props: HeadingVariantProps): Record<string, string> {
  return {
    className: "ds-heading",
    "data-role": props.role ?? headingDefaults.role,
    "data-tone": props.tone ?? headingDefaults.tone,
  };
}

/** Component-owned copy (English), from the recipe. */
export const headingCopy = {} as const;

/** Slot class names. */
export const headingSlots = {"root":"ds-heading"} as const;
