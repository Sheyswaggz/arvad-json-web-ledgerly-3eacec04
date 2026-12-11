// Generated from the recipe and the definition's choices; do not edit.
export const gridItemOptions = {
  "span": ["1","2","3","4","5","6","7","8","9","10","11","12"],
  "span-medium": ["1","2","3","4","5","6","7","8","9","10","11","12","same"],
} as const;

export type GridItemSpan = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12";
export type GridItemSpanMedium = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12" | "same";

export interface GridItemVariantProps {
  /** 1: one column from medium (600 px) up; 2: 2 of 12 columns from medium (600 px) up; 3: 3 of 12 columns from medium (600 px) up; 4: 4 of 12 columns from medium (600 px) up; 5: 5 of 12 columns from medium (600 px) up; 6: 6 of 12 columns from medium (600 px) up; 7: 7 of 12 columns from medium (600 px) up; 8: 8 of 12 columns from medium (600 px) up; 9: 9 of 12 columns from medium (600 px) up; 10: 10 of 12 columns from medium (600 px) up; 11: 11 of 12 columns from medium (600 px) up; 12: the whole row from medium (600 px) up. Default: 12. */
  span?: GridItemSpan;
  /** 1: one column from medium (600 px) to expanded (1024 px); 2: 2 of 12 columns from medium (600 px) to expanded (1024 px); 3: 3 of 12 columns from medium (600 px) to expanded (1024 px); 4: 4 of 12 columns from medium (600 px) to expanded (1024 px); 5: 5 of 12 columns from medium (600 px) to expanded (1024 px); 6: 6 of 12 columns from medium (600 px) to expanded (1024 px); 7: 7 of 12 columns from medium (600 px) to expanded (1024 px); 8: 8 of 12 columns from medium (600 px) to expanded (1024 px); 9: 9 of 12 columns from medium (600 px) to expanded (1024 px); 10: 10 of 12 columns from medium (600 px) to expanded (1024 px); 11: 11 of 12 columns from medium (600 px) to expanded (1024 px); 12: the whole row from medium (600 px) to expanded (1024 px); same: the same columns as span from medium (600 px) up. Default: same. */
  spanMedium?: GridItemSpanMedium;
}

export const gridItemDefaults = {"span":"12","spanMedium":"same"} as const;

/** The root's class and data attributes for these variant props. */
export function gridItemAttributes(props: GridItemVariantProps): Record<string, string> {
  return {
    className: "ds-grid-item",
    "data-span": props.span ?? gridItemDefaults.span,
    "data-span-medium": props.spanMedium ?? gridItemDefaults.spanMedium,
  };
}

/** Component-owned copy (English), from the recipe. */
export const gridItemCopy = {} as const;

/** Slot class names. */
export const gridItemSlots = {"root":"ds-grid-item"} as const;
