// Generated from the recipe and the definition's choices; do not edit.
export const drawerOptions = {
  "side": ["end","start"],
  "frame": ["overlay","inline"],
} as const;

export type DrawerSide = "end" | "start";
export type DrawerFrame = "overlay" | "inline";

export interface DrawerVariantProps {
  /** end: slides from the end edge (right in left-to-right languages): details and filters; start: slides from the start edge: navigation. Default: end. */
  side?: DrawerSide;
  /** overlay: in a modal layer over the page, fixed to the viewport; inline: in the page flow with its scrim, for documentation previews. Default: overlay. */
  frame?: DrawerFrame;
}

export const drawerDefaults = {"side":"end","frame":"overlay"} as const;

/** The root's class and data attributes for these variant props. */
export function drawerAttributes(props: DrawerVariantProps): Record<string, string> {
  return {
    className: "ds-drawer",
    "data-side": props.side ?? drawerDefaults.side,
    "data-frame": props.frame ?? drawerDefaults.frame,
  };
}

/** Component-owned copy (English), from the recipe. */
export const drawerCopy = {"close":"Close"} as const;

/** Slot class names. */
export const drawerSlots = {"root":"ds-drawer","panel":"ds-drawer-panel","dialog":"ds-drawer-dialog","header":"ds-drawer-header","title":"ds-drawer-title","close":"ds-drawer-close","body":"ds-drawer-body","footer":"ds-drawer-footer"} as const;
