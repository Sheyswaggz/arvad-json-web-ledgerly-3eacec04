// Generated from the recipe and the definition's choices; do not edit.
export const treeOptions = {
} as const;


export interface TreeVariantProps {
}

export const treeDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function treeAttributes(props: TreeVariantProps): Record<string, string> {
  return {
    className: "ds-tree",
  };
}

/** Component-owned copy (English), from the recipe. */
export const treeCopy = {"loading":"Loading"} as const;

/** Slot class names. */
export const treeSlots = {"root":"ds-tree","item":"ds-tree-item","content":"ds-tree-content","chevron":"ds-tree-chevron","spacer":"ds-tree-spacer","icon":"ds-tree-icon","label":"ds-tree-label"} as const;
