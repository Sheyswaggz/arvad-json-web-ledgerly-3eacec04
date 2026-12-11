/** How many actions a page offers at its head and in its quick-actions row together. */
export const QUICK_ACTIONS_MAX = 4;

/**
 * The actions a person may run, for quick actions (research/ui-quality.md §5): the top-bar actions, then the palette's
 * in section order, each once, only those `allowed`, at most `max`.
 */
export function quickActionIds(
  topBar: readonly string[],
  palette: readonly { actions: readonly { id: string }[] }[],
  allowed: (id: string) => boolean,
  max: number = QUICK_ACTIONS_MAX,
): string[] {
  return [...new Set([...topBar, ...palette.flatMap((s) => s.actions.map((a) => a.id))])]
    .filter(allowed)
    .slice(0, max);
}

/**
 * The first action leads the page header; the others form the quick-actions row, which shows only from two (a row
 * of one reads as unfinished).
 */
export function splitQuickActions(ids: readonly string[]): {
  primary: string | undefined;
  row: string[];
} {
  const [primary, ...rest] = ids;
  return { primary, row: rest.length > 1 ? rest : [] };
}
