/** A record as a recent list shows it: its title, where it opens and when it was added. */
export interface RecentRow {
  /** The record's id. */
  id: string;
  /** Its human-readable name. */
  title: string;
  /** Its detail page; none when its module has no list page to open it from. */
  href?: string;
  /** When it was added (ISO). */
  at: string;
}

/** How many rows a recent list shows: five to seven reads as a glance (research/ui-quality.md §5). */
export const RECENT_LIMIT = 6;

/** A row's name: its title, name or label field, else its id, never blank. */
export function recentTitle(row: Readonly<Record<string, unknown>>): string {
  for (const field of ["title", "name", "label"]) {
    const value = row[field];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number") return String(value);
  }
  return String(row.id);
}

/**
 * A list API's newest rows as recent rows, at most `limit`: each opens `<listHref>/<id>` when the module has a list
 * page. Rows without an id or a creation time are left out.
 */
export function recentRows(
  rows: readonly Readonly<Record<string, unknown>>[],
  listHref: string | undefined,
  limit: number = RECENT_LIMIT,
): RecentRow[] {
  return rows
    .filter((r) => typeof r.id === "string" && r.id !== "" && typeof r.createdAt === "string")
    .slice(0, limit)
    .map((r) => {
      const id = r.id as string;
      return {
        id,
        title: recentTitle(r),
        ...(listHref ? { href: `${listHref}/${encodeURIComponent(id)}` } : {}),
        at: r.createdAt as string,
      };
    });
}
