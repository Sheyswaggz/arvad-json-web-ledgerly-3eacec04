// Generated from the recipe and the definition's choices; do not edit.
export const gridListOptions = {
  "appearance": ["plain"],
  "avatarShape": ["circle"],
  "leading-column": ["none","mark","icon","avatar"],
  "dividers": ["inset"],
} as const;

export type GridListAppearance = "plain";
export type GridListAvatarShape = "circle";
export type GridListLeadingColumn = "none" | "mark" | "icon" | "avatar";
export type GridListDividers = "inset";

export interface GridListVariantProps {
  /** plain: rows on the page surface. Default: plain. */
  appearance?: GridListAppearance;
  /** circle: loading rows show a round avatar. Default: circle. */
  avatarShape?: GridListAvatarShape;
  /** none: rows draw a leading avatar or icon only where they have one; mark: every row keeps a column for a small mark (an unread dot), shown or not; icon: every row keeps a column for an icon, shown or not; avatar: every row keeps a column for an avatar, shown or not. Default: none. */
  leadingColumn?: GridListLeadingColumn;
  /** inset: a hairline that starts after the leading avatar or icon. Default: inset. */
  dividers?: GridListDividers;
}

export const gridListDefaults = {"appearance":"plain","avatarShape":"circle","leadingColumn":"none","dividers":"inset"} as const;

/** The root's class and data attributes for these variant props. */
export function gridListAttributes(props: GridListVariantProps): Record<string, string> {
  return {
    className: "ds-grid-list",
    "data-appearance": props.appearance ?? gridListDefaults.appearance,
    "data-avatarShape": props.avatarShape ?? gridListDefaults.avatarShape,
    "data-leading-column": props.leadingColumn ?? gridListDefaults.leadingColumn,
    "data-dividers": props.dividers ?? gridListDefaults.dividers,
  };
}

/** Component-owned copy (English), from the recipe. */
export const gridListCopy = {"select":"Select","loading":"Loading"} as const;

/** Slot class names. */
export const gridListSlots = {"root":"ds-grid-list","item":"ds-grid-list-item","checkbox":"ds-grid-list-checkbox","check":"ds-grid-list-check","leading":"ds-grid-list-leading","content":"ds-grid-list-content","text":"ds-grid-list-text","label":"ds-grid-list-label","details":"ds-grid-list-details","description":"ds-grid-list-description","meta":"ds-grid-list-meta","trailing":"ds-grid-list-trailing","placeholderAvatar":"ds-grid-list-placeholder-avatar"} as const;
