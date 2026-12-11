// Generated from the recipe and the definition's choices; do not edit.
export const avatarGroupOptions = {
  "size": ["sm","md","lg"],
  "shape": ["circle"],
} as const;

export type AvatarGroupSize = "sm" | "md" | "lg";
export type AvatarGroupShape = "circle";

export interface AvatarGroupVariantProps {
  /** sm: table cells and dense rows; md: the default; lg: team and cohort headers. Default: md. */
  size?: AvatarGroupSize;
  /** circle: circular avatars. Default: circle. */
  shape?: AvatarGroupShape;
}

export const avatarGroupDefaults = {"size":"md","shape":"circle"} as const;

/** The root's class and data attributes for these variant props. */
export function avatarGroupAttributes(props: AvatarGroupVariantProps): Record<string, string> {
  return {
    className: "ds-avatar-group",
    "data-size": props.size ?? avatarGroupDefaults.size,
    "data-shape": props.shape ?? avatarGroupDefaults.shape,
  };
}

/** Component-owned copy (English), from the recipe. */
export const avatarGroupCopy = {"more":"{count} more"} as const;

/** Slot class names. */
export const avatarGroupSlots = {"root":"ds-avatar-group","item":"ds-avatar-group-item","overflow":"ds-avatar-group-overflow"} as const;
