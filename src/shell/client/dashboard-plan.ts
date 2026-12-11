import type { WidgetDef } from "../api/registry-types";

/** The most stats the stat row holds (research/ui-quality.md §5). */
export const STATS_MAX = 4;
/** The most recent-records cards the dashboard shows, so several owners never stack a column of lists. */
export const RECENT_LISTS_MAX = 4;

/** A widget's owner: the module or domain its id starts with. */
const ownerOf = (w: { id: string }) => w.id.slice(0, w.id.indexOf("."));

/**
 * Up to `max` items taken in turn by owner, owners in the order they first appear: each owner's first item, then
 * each one's second, so one owner never fills the selection alone. The result keeps that turn order.
 */
export function inTurn<T extends { id: string }>(items: readonly T[], max: number): T[] {
  const byOwner = new Map<string, T[]>();
  for (const item of items)
    byOwner.set(ownerOf(item), [...(byOwner.get(ownerOf(item)) ?? []), item]);
  const out: T[] = [];
  for (let round = 0; out.length < max; round++) {
    const next = [...byOwner.values()].flatMap((list) => (list[round] ? [list[round]!] : []));
    if (!next.length) break;
    out.push(...next.slice(0, max - out.length));
  }
  return out;
}

/**
 * The widgets the dashboard shows of those this person may read, in registry order (owners as the sidebar lists
 * them): the stat row taken in turn by owner, the first chart, and the recent lists taken in turn by owner. Only
 * these are read.
 */
export function dashboardPlan(allowed: readonly WidgetDef[]): {
  stats: WidgetDef[];
  chart: WidgetDef | undefined;
  lists: WidgetDef[];
} {
  return {
    stats: inTurn(
      allowed.filter((w) => w.kind === "stat"),
      STATS_MAX,
    ),
    chart: allowed.find((w) => w.kind === "chart"),
    lists: inTurn(
      allowed.filter((w) => w.kind === "list"),
      RECENT_LISTS_MAX,
    ),
  };
}
