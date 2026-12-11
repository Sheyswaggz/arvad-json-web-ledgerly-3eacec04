// Generated from the recipe and the definition's choices; do not edit.
export const gridOptions = {
  "columns": ["1","2","3","4","6","12","1/2","1/2/3","1/2/4","1/3","1/12","2/4","2/3/6","4/8/12"],
  "gap": ["none","sm","md","lg","gutter"],
  "align": ["stretch","start","center"],
} as const;

export type GridColumns = "1" | "2" | "3" | "4" | "6" | "12" | "1/2" | "1/2/3" | "1/2/4" | "1/3" | "1/12" | "2/4" | "2/3/6" | "4/8/12";
export type GridGap = "none" | "sm" | "md" | "lg" | "gutter";
export type GridAlign = "stretch" | "start" | "center";

export interface GridVariantProps {
  /** 1: one column; 2: two equal columns: a split view or a pair of cards; 3: three equal columns: card grids on wide screens; 4: four equal columns: KPI rows and product tiles; 6: six equal columns: thumbnails and logos; 12: the twelve-column page grid; 1/2: 1 on compact screens, 2 on medium (600 px) up; 1/2/3: 1 on compact screens, 2 on medium (600 px) up, 3 on expanded (1024 px) up; 1/2/4: 1 on compact screens, 2 on medium (600 px) up, 4 on expanded (1024 px) up; 1/3: 1 on compact screens, 3 on medium (600 px) up; 1/12: 1 on compact screens, 12 on medium (600 px) up; 2/4: 2 on compact screens, 4 on medium (600 px) up; 2/3/6: 2 on compact screens, 3 on medium (600 px) up, 6 on expanded (1024 px) up; 4/8/12: 4 on compact screens, 8 on medium (600 px) up, 12 on expanded (1024 px) up. Default: 1/2/3. */
  columns?: GridColumns;
  /** none: no gap; sm: tight cells: thumbnails and chips; md: the default between cards; lg: roomy cells: feature tiles; gutter: the page gutter, for page-level columns. Default: md. */
  gap?: GridGap;
  /** stretch: cells in a row share its height; start: cells keep their own height, top-aligned; center: cells centre in their row. Default: stretch. */
  align?: GridAlign;
}

export const gridDefaults = {"columns":"1/2/3","gap":"md","align":"stretch"} as const;

/** The root's class and data attributes for these variant props. */
export function gridAttributes(props: GridVariantProps): Record<string, string> {
  return {
    className: "ds-grid",
    "data-columns": props.columns ?? gridDefaults.columns,
    "data-gap": props.gap ?? gridDefaults.gap,
    "data-align": props.align ?? gridDefaults.align,
  };
}

/** Component-owned copy (English), from the recipe. */
export const gridCopy = {} as const;

/** Slot class names. */
export const gridSlots = {"root":"ds-grid"} as const;
