// Generated from the recipe and the definition's choices; do not edit.
export const textOptions = {
  "role": ["display.lg","display.md","display.sm","headline.lg","headline.md","headline.sm","title.lg","title.md","title.sm","body.lg","body.md","body.sm","label.lg","label.md","label.sm","caption","overline","code"],
  "tone": ["primary","secondary","brand","link","danger","success","warning","info","inherit"],
  "truncate": ["none","line"],
  "align": ["start","center","end"],
} as const;

export type TextRole = "display.lg" | "display.md" | "display.sm" | "headline.lg" | "headline.md" | "headline.sm" | "title.lg" | "title.md" | "title.sm" | "body.lg" | "body.md" | "body.sm" | "label.lg" | "label.md" | "label.sm" | "caption" | "overline" | "code";
export type TextTone = "primary" | "secondary" | "brand" | "link" | "danger" | "success" | "warning" | "info" | "inherit";
export type TextTruncate = "none" | "line";
export type TextAlign = "start" | "center" | "end";

export interface TextVariantProps {
  /** display.lg: the largest hero line; display.md: a hero line; display.sm: a short hero line or a big number; headline.lg: page titles; headline.md: section titles; headline.sm: subsection titles; title.lg: card and dialog titles; title.md: list and panel titles; title.sm: small titles and emphasised labels; body.lg: lead paragraphs; body.md: the default running text; body.sm: secondary running text and dense tables; label.lg: control labels; label.md: small control labels and metadata; label.sm: the smallest labels: badges and counters; caption: captions and footnotes; overline: an eyebrow above a title; code: inline code and identifiers. Default: body.md. */
  role?: TextRole;
  /** primary: the main text colour; secondary: supporting text: descriptions and metadata; brand: text in the primary colour, for emphasis; link: the link colour, for text that sits beside a link and must match it; danger: errors and destructive outcomes; success: confirmations and positive outcomes; warning: cautions; info: neutral notices; inherit: the parent's colour. Default: primary. */
  tone?: TextTone;
  /** none: text wraps; line: text stays on one line and ends in an ellipsis; string children become its tooltip. Default: none. */
  truncate?: TextTruncate;
  /** start: aligned to the reading start; center: centred; end: aligned to the reading end. Default: start. */
  align?: TextAlign;
}

export const textDefaults = {"role":"body.md","tone":"primary","truncate":"none","align":"start"} as const;

/** The root's class and data attributes for these variant props. */
export function textAttributes(props: TextVariantProps): Record<string, string> {
  return {
    className: "ds-text",
    "data-role": props.role ?? textDefaults.role,
    "data-tone": props.tone ?? textDefaults.tone,
    "data-truncate": props.truncate ?? textDefaults.truncate,
    "data-align": props.align ?? textDefaults.align,
  };
}

/** Component-owned copy (English), from the recipe. */
export const textCopy = {} as const;

/** Slot class names. */
export const textSlots = {"root":"ds-text"} as const;
