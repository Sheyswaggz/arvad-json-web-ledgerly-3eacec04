// Generated from the recipe and the definition's choices; do not edit.
export const segmentedControlOptions = {
  "size": ["sm","md","lg"],
} as const;

export type SegmentedControlSize = "sm" | "md" | "lg";

export interface SegmentedControlVariantProps {
  /** sm: dense toolbars, beside small buttons and fields; md: the default, beside default buttons and fields; lg: beside large buttons and fields. Default: md. */
  size?: SegmentedControlSize;
}

export const segmentedControlDefaults = {"size":"md"} as const;

/** The root's class and data attributes for these variant props. */
export function segmentedControlAttributes(props: SegmentedControlVariantProps): Record<string, string> {
  return {
    className: "ds-segmented-control",
    "data-size": props.size ?? segmentedControlDefaults.size,
  };
}

/** Component-owned copy (English), from the recipe. */
export const segmentedControlCopy = {} as const;

/** Slot class names. */
export const segmentedControlSlots = {"root":"ds-segmented-control","item":"ds-segmented-control-item","icon":"ds-segmented-control-icon"} as const;
