// Generated from the recipe and the definition's choices; do not edit.
export const dialogOptions = {
  "kind": ["standard","alert"],
  "size": ["sm","md","lg"],
  "compact": ["sheet"],
  "frame": ["overlay","inline"],
} as const;

export type DialogKind = "standard" | "alert";
export type DialogSize = "sm" | "md" | "lg";
export type DialogCompact = "sheet";
export type DialogFrame = "overlay" | "inline";

export interface DialogVariantProps {
  /** standard: a task or a choice; closes on Escape, the close button or a press outside; alert: an urgent decision such as a destructive confirmation; role alertdialog, no close button, always centred. Default: standard. */
  kind?: DialogKind;
  /** sm: a confirmation or a single choice; md: the default: a short form; lg: a longer form or a preview. Default: md. */
  size?: DialogSize;
  /** sheet: below 600 px a standard dialog becomes a bottom sheet. Default: sheet. */
  compact?: DialogCompact;
  /** overlay: in a modal layer over the page, fixed to the viewport; inline: in the page flow with its scrim, for documentation previews. Default: overlay. */
  frame?: DialogFrame;
}

export const dialogDefaults = {"kind":"standard","size":"md","compact":"sheet","frame":"overlay"} as const;

/** The root's class and data attributes for these variant props. */
export function dialogAttributes(props: DialogVariantProps): Record<string, string> {
  return {
    className: "ds-dialog",
    "data-kind": props.kind ?? dialogDefaults.kind,
    "data-size": props.size ?? dialogDefaults.size,
    "data-compact": props.compact ?? dialogDefaults.compact,
    "data-frame": props.frame ?? dialogDefaults.frame,
  };
}

/** Component-owned copy (English), from the recipe. */
export const dialogCopy = {"close":"Close"} as const;

/** Slot class names. */
export const dialogSlots = {"root":"ds-dialog","modal":"ds-dialog-modal","dialog":"ds-dialog-dialog","header":"ds-dialog-header","title":"ds-dialog-title","close":"ds-dialog-close","body":"ds-dialog-body","footer":"ds-dialog-footer"} as const;
