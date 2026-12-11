// Generated from the recipe and the definition's choices; do not edit.
export const tableOptions = {
  "density": ["comfortable"],
  "overflow": ["scroll","visible"],
  "responsive": ["cards"],
} as const;

export type TableDensity = "comfortable";
export type TableOverflow = "scroll" | "visible";
export type TableResponsive = "cards";

export interface TableVariantProps {
  /** comfortable: rows at the large control height. Default: comfortable. */
  density?: TableDensity;
  /** scroll: the table scrolls sideways inside its box on narrow screens; the header sticks inside the box; visible: the table never scrolls on its own; the header sticks to the page. Default: scroll. */
  overflow?: TableOverflow;
  /** cards: each row becomes a stacked card below 600 px. Default: cards. */
  responsive?: TableResponsive;
}

export const tableDefaults = {"density":"comfortable","overflow":"scroll","responsive":"cards"} as const;

/** The root's class and data attributes for these variant props. */
export function tableAttributes(props: TableVariantProps): Record<string, string> {
  return {
    className: "ds-table",
    "data-density": props.density ?? tableDefaults.density,
    "data-overflow": props.overflow ?? tableDefaults.overflow,
    "data-responsive": props.responsive ?? tableDefaults.responsive,
  };
}

/** Component-owned copy (English), from the recipe. */
export const tableCopy = {"sortAscending":"Sort ascending","sortDescending":"Sort descending","resize":"Resize column","resizer":"Resize {column}","selectAll":"Select all","selectRow":"Select","loading":"Loading rows"} as const;

/** Slot class names. */
export const tableSlots = {"root":"ds-table","table":"ds-table-table","header":"ds-table-header","body":"ds-table-body","column":"ds-table-column","row":"ds-table-row","cell":"ds-table-cell","cellLabel":"ds-table-cell-label","rowHeader":"ds-table-row-header","numeric":"ds-table-numeric","short":"ds-table-short","label":"ds-table-label","sort":"ds-table-sort","checkbox":"ds-table-checkbox","check":"ds-table-check","scroll":"ds-table-scroll","columnMenu":"ds-table-column-menu","resizer":"ds-table-resizer","placeholder":"ds-table-placeholder","placeholderNumeric":"ds-table-placeholder-numeric","narrowHidden":"ds-table-narrow-hidden"} as const;
