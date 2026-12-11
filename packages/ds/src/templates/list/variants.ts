// Generated from the recipe and the definition's choices; do not edit.
export const listOptions = {
} as const;


export interface ListVariantProps {
}

export const listDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function listAttributes(props: ListVariantProps): Record<string, string> {
  return {
    className: "ds-list",
  };
}

/** Component-owned copy (English), from the recipe. */
export const listCopy = {"filters":"Filters","sortBy":"Sort by","clearFilters":"Clear filters","results":"{count} results","select":"Select","cancel":"Cancel","selected":"{count} selected","loading":"Loading results","tryAgain":"Try again","emptyTitle":"No results match your filters","emptyBody":"Try fewer filters or a different search.","errorTitle":"We couldn't load these results","errorBody":"Check your connection, then try again."} as const;

/** Slot class names. */
export const listSlots = {"root":"ds-list","heading":"ds-list-heading","header":"ds-list-header","toolbar":"ds-list-toolbar","search":"ds-list-search","controls":"ds-list-controls","chips":"ds-list-chips","layout":"ds-list-layout","facets":"ds-list-facets","results":"ds-list-results","contextual":"ds-list-contextual","count":"ds-list-count","items":"ds-list-items","cell":"ds-list-cell","thumb":"ds-list-thumb","footer":"ds-list-footer"} as const;
