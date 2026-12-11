import type { CommandSection } from "@app/ds";
import { keepPreviousData, useQueries } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { API_ACCESS, SEARCH } from "../../generated/registry";
import type { SearchProviderDef } from "../api/registry-types";
import { can } from "./guards";
import { has, t, type MessageKey } from "./i18n";
import type { Me } from "./me";
import { useExists } from "./modes";
import { callPath, queryKeyOf } from "./rpc";
import { hitsOf, searchQuery } from "./search-hits";

/** How long typing pauses before the providers are asked: each keystroke within it replaces the last query. */
export const SEARCH_DEBOUNCE_MS = 200;

/** Whether this person may search a provider: its list's permission and plan, and its pages exist in this mode. */
function searchable(me: Me, exists: (to: string) => boolean) {
  return (p: SearchProviderDef) => {
    const need = API_ACCESS[p.list.join(".")];
    return (
      exists(p.to) &&
      can(me, need?.permission) &&
      (!need?.entitlement || me.entitlements.includes(need.entitlement))
    );
  };
}

function useDebounced(value: string | null, ms: number): string | null {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return value === null ? null : settled;
}

/** Where one provider's search stands: its answer's rows, still answering, or failed (with a way to ask again). */
export type ProviderResult =
  | { state: "pending" }
  | { state: "error"; retry: () => void }
  | { state: "done"; rows: Record<string, unknown>[] };

/**
 * The palette's record sections, one per provider, each marked `matched` (the provider matched it to the query on
 * its server, so the palette lists it as it is): the hits, a row saying it is still searching, or a row that searches
 * again after a failure. A provider that found nothing has no section, so the palette's empty state shows when none
 * did and nothing else matches.
 */
export function searchSections(
  providers: readonly SearchProviderDef[],
  results: readonly ProviderResult[],
  text: {
    title: (p: SearchProviderDef) => string;
    searching: (source: string) => string;
    failed: (source: string) => string;
    retry: string;
  },
  labelOf: (key: string) => string | null,
  onOpen: (href: string) => void,
): CommandSection[] {
  return providers.flatMap((p, n) => {
    const result = results[n] ?? { state: "pending" };
    const title = text.title(p);
    const id = `search:${p.id}`;
    const section = (items: CommandSection["items"]): CommandSection[] => [
      { id, title, matched: true, items },
    ];
    if (result.state === "pending")
      return section([{ id: `${id}:pending`, label: text.searching(title) }]);
    if (result.state === "error")
      return section([
        {
          id: `${id}:error`,
          label: text.failed(title),
          description: text.retry,
          onAction: result.retry,
        },
      ]);
    const hits = hitsOf(p, result.rows, labelOf);
    if (!hits.length) return [];
    return section(
      hits.map((h) => ({
        id: h.id,
        label: h.label,
        ...(h.description ? { description: h.description } : {}),
        onAction: () => onOpen(h.href),
      })),
    );
  });
}

/**
 * The command palette's record results for its query: each provider's list API asked once typing pauses, an answer
 * no longer wanted cancelled, the hits grouped under the provider's heading. The last answer stays while the next
 * loads, so results do not blink between keystrokes.
 */
export function usePaletteSearch(
  me: Me,
  typed: string,
  onOpen: (href: string) => void,
): CommandSection[] {
  const exists = useExists();
  const providers = SEARCH.filter(searchable(me, exists));
  const query = useDebounced(searchQuery(typed), SEARCH_DEBOUNCE_MS);
  const results = useQueries({
    queries: providers.map((p) => ({
      queryKey: queryKeyOf(p.list, { q: query ?? "" }),
      // The signal aborts the request once no one waits for this query's answer (the next keystroke's replaced it).
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        callPath(p.list, { q: query ?? "" }, { signal }) as Promise<{
          rows: Record<string, unknown>[];
        }>,
      enabled: query !== null,
      placeholderData: keepPreviousData,
      retry: false,
    })),
  });
  if (query === null || searchQuery(typed) === null) return [];
  return searchSections(
    providers,
    results.map((r): ProviderResult =>
      r.isPending
        ? { state: "pending" }
        : r.isError
          ? { state: "error", retry: () => void r.refetch() }
          : { state: "done", rows: r.data?.rows ?? [] },
    ),
    {
      title: (p) => t(p.label as MessageKey),
      searching: (source) => t("shell.palette.searching", { source }),
      failed: (source) => t("shell.palette.searchFailed", { source }),
      retry: t("shell.palette.retry"),
    },
    (key) => (has(key) ? t(key) : null),
    onOpen,
  );
}
