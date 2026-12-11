// Generated from the recipe and the definition's choices; do not edit.
export const sheetOptions = {
  "frame": ["overlay","inline"],
} as const;

export type SheetFrame = "overlay" | "inline";

export interface SheetVariantProps {
  /** overlay: in a modal layer over the page, fixed to the viewport; inline: in the page flow with its scrim, for documentation previews. Default: overlay. */
  frame?: SheetFrame;
}

export const sheetDefaults = {"frame":"overlay"} as const;

/** The root's class and data attributes for these variant props. */
export function sheetAttributes(props: SheetVariantProps): Record<string, string> {
  return {
    className: "ds-sheet",
    "data-frame": props.frame ?? sheetDefaults.frame,
  };
}

/** Component-owned copy (English), from the recipe. */
export const sheetCopy = {} as const;

/** Slot class names. */
export const sheetSlots = {"root":"ds-sheet","panel":"ds-sheet-panel","handle":"ds-sheet-handle","dialog":"ds-sheet-dialog","header":"ds-sheet-header","title":"ds-sheet-title","description":"ds-sheet-description","body":"ds-sheet-body","footer":"ds-sheet-footer"} as const;
