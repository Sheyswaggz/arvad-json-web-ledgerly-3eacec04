// Generated from the recipe and the definition's choices; do not edit.
export const commandPaletteOptions = {
  "frame": ["overlay","inline"],
} as const;

export type CommandPaletteFrame = "overlay" | "inline";

export interface CommandPaletteVariantProps {
  /** overlay: in a modal layer over the page, fixed to the viewport; inline: in the page flow with its scrim, for documentation previews. Default: overlay. */
  frame?: CommandPaletteFrame;
}

export const commandPaletteDefaults = {"frame":"overlay"} as const;

/** The root's class and data attributes for these variant props. */
export function commandPaletteAttributes(props: CommandPaletteVariantProps): Record<string, string> {
  return {
    className: "ds-command-palette",
    "data-frame": props.frame ?? commandPaletteDefaults.frame,
  };
}

/** Component-owned copy (English), from the recipe. */
export const commandPaletteCopy = {"label":"Search commands","placeholder":"Search courses, pages and actions","recent":"Recent","empty":"No results for “{query}”","close":"Esc"} as const;

/** Slot class names. */
export const commandPaletteSlots = {"root":"ds-command-palette","modal":"ds-command-palette-modal","dialog":"ds-command-palette-dialog","search":"ds-command-palette-search","searchIcon":"ds-command-palette-search-icon","input":"ds-command-palette-input","hint":"ds-command-palette-hint","results":"ds-command-palette-results","list":"ds-command-palette-list","section":"ds-command-palette-section","header":"ds-command-palette-header","item":"ds-command-palette-item","icon":"ds-command-palette-icon","text":"ds-command-palette-text","label":"ds-command-palette-label","description":"ds-command-palette-description","shortcut":"ds-command-palette-shortcut","empty":"ds-command-palette-empty"} as const;
