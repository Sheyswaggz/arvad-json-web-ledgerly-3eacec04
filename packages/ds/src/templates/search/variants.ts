// Generated from the recipe and the definition's choices; do not edit.
export const searchOptions = {
} as const;


export interface SearchVariantProps {
}

export const searchDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function searchAttributes(props: SearchVariantProps): Record<string, string> {
  return {
    className: "ds-search",
  };
}

/** Component-owned copy (English), from the recipe. */
export const searchCopy = {"recent":"Recent searches","popular":"Popular searches","related":"Related searches","results":"{count} results for “{query}”","noResultsTitle":"No results for “{query}”","noResultsBody":"Check the spelling, or try a shorter or more general search.","clearSearch":"Clear search","seeAll":"See all","removeRecent":"Remove {label}","loading":"Loading results"} as const;

/** Slot class names. */
export const searchSlots = {"root":"ds-search","heading":"ds-search-heading","hero":"ds-search-hero","layout":"ds-search-layout","groups":"ds-search-groups","section":"ds-search-section","aside":"ds-search-aside","chips":"ds-search-chips","count":"ds-search-count"} as const;
