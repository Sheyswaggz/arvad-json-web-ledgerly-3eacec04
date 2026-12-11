// A table's sort descriptor (react-aria's `SortDescriptor`, which the design system's TableTemplate takes) and a
// generated list API's `sort` input, each from the other, so a table that sorts on the server pages in its order.

/** A list API's order: one of the entity's sortable fields, ascending or descending. */
export interface ListSort<F extends string = string> {
  /** The field the list orders by. */
  field: F;
  /** Ascending or descending; absent values come last either way. */
  dir: "asc" | "desc";
}

/** The sort a design-system table reports: the column's id and the direction. */
export interface TableSortDescriptor {
  /** The column's id, which is the row field it shows. */
  column: string | number;
  /** The direction the column header shows. */
  direction: "ascending" | "descending";
}

/**
 * The list API's order for a table's sort; undefined when the table sorts by none or by a column the list cannot
 * order by, so the list keeps its newest-first order.
 */
export function listSort<F extends string>(
  sort: TableSortDescriptor | undefined,
  fields: readonly F[],
): ListSort<F> | undefined {
  if (!sort) return undefined;
  const field = fields.find((f) => f === String(sort.column));
  return field === undefined
    ? undefined
    : { field, dir: sort.direction === "descending" ? "desc" : "asc" };
}

/** The table's sort for a list order, for the table's controlled `sort`. */
export function tableSort(sort: ListSort | undefined): TableSortDescriptor | undefined {
  return sort
    ? {
        column: sort.field,
        direction: sort.dir === "desc" ? "descending" : "ascending",
      }
    : undefined;
}
