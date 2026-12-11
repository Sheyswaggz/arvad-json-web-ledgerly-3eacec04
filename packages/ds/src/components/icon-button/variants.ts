// Generated from the recipe and the definition's choices; do not edit.
export const iconButtonOptions = {
  "emphasis": ["standard","filled","outlined"],
  "size": ["sm","md","lg"],
} as const;

export type IconButtonEmphasis = "standard" | "filled" | "outlined";
export type IconButtonSize = "sm" | "md" | "lg";

export interface IconButtonVariantProps {
  /** standard: an icon on the surface; toolbars, cards and dismiss buttons; filled: the main action when it is an icon: play, send; outlined: a secondary icon action with a visible boundary. Default: standard. */
  emphasis?: IconButtonEmphasis;
  /** sm: dense rows and chips; md: the default; lg: media controls and touch-first layouts. Default: md. */
  size?: IconButtonSize;
}

export const iconButtonDefaults = {"emphasis":"standard","size":"md"} as const;

/** The root's class and data attributes for these variant props. */
export function iconButtonAttributes(props: IconButtonVariantProps): Record<string, string> {
  return {
    className: "ds-icon-button",
    "data-emphasis": props.emphasis ?? iconButtonDefaults.emphasis,
    "data-size": props.size ?? iconButtonDefaults.size,
  };
}

/** Component-owned copy (English), from the recipe. */
export const iconButtonCopy = {} as const;

/** Slot class names. */
export const iconButtonSlots = {"root":"ds-icon-button","icon":"ds-icon-button-icon"} as const;
