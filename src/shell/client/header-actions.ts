import type { ActionEntry } from "../api/registry-types";
import { quickActionIds, splitQuickActions } from "../kit/quick-actions";

/** The header's page actions by their ids: the primary, and at most one secondary. */
export interface HeaderChoice {
  /** The first action the person may run. */
  primary?: string;
  /** The next one, the page's only secondary action. */
  secondary?: string;
}

/** The dashboard's own actions (research/ui-quality.md §5): its page header's primary and its quick-actions row. */
export function dashboardActions(
  registry: {
    topBar: readonly string[];
    palette: readonly { actions: readonly { id: string }[] }[];
  },
  allowed: (id: string) => boolean,
): { primary: string | undefined; row: string[] } {
  return splitQuickActions(quickActionIds(registry.topBar, registry.palette, allowed));
}

/** A route path as the registry keys it: `/probe/` (an index route's full path) is `/probe`. */
export const pageKey = (fullPath: string) =>
  fullPath.length > 1 ? fullPath.replace(/\/+$/, "") : fullPath;

/**
 * The header's actions on a page: its owner's list from the registry, the first the person may run as the primary
 * and the next as the one secondary (research/ui-quality.md §4). A page the registry does not list (a shell page, a
 * src/custom/ page) offers none, and so does one whose list is empty because it draws its own primary.
 */
export function headerChoice(
  pages: Readonly<Record<string, readonly string[]>>,
  page: string | null,
  allowed: (id: string) => boolean,
): HeaderChoice {
  const offered = page !== null ? (pages[pageKey(page)] ?? []) : [];
  const [first, next] = offered.filter(allowed);
  return {
    ...(first ? { primary: first } : {}),
    ...(next ? { secondary: next } : {}),
  };
}

/** Whether the plan holds what an action needs: an API action its API's entitlement; other kinds name none. */
export function entitled(
  action: ActionEntry | undefined,
  access: Readonly<Record<string, { entitlement?: string }>>,
  entitlements: readonly string[],
): boolean {
  if (!action || action.kind !== "api") return true;
  const need = access[action.api.join(".")]?.entitlement;
  return !need || entitlements.includes(need);
}
