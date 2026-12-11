// Generated from the recipe and the definition's choices; do not edit.
export const paginationOptions = {
  "labels": ["visible","hidden"],
} as const;

export type PaginationLabels = "visible" | "hidden";

export interface PaginationVariantProps {
  /** visible: Previous and Next show their words beside the arrows; hidden: Previous and Next show arrows only (their names stay for assistive technology). Default: visible. */
  labels?: PaginationLabels;
}

export const paginationDefaults = {"labels":"visible"} as const;

/** The root's class and data attributes for these variant props. */
export function paginationAttributes(props: PaginationVariantProps): Record<string, string> {
  return {
    className: "ds-pagination",
    "data-labels": props.labels ?? paginationDefaults.labels,
  };
}

/** Component-owned copy (English), from the recipe. */
export const paginationCopy = {"label":"Pagination","previous":"Previous","next":"Next","page":"Page {page}","current":"Page {page}, current page"} as const;

/** Slot class names. */
export const paginationSlots = {"root":"ds-pagination","list":"ds-pagination-list","item":"ds-pagination-item","page":"ds-pagination-page","icon":"ds-pagination-icon","stepLabel":"ds-pagination-step-label","ellipsis":"ds-pagination-ellipsis"} as const;
