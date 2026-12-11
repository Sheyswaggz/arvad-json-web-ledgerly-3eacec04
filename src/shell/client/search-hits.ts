import type { SearchProviderDef } from "../api/registry-types";

/** A record a search provider found, as the command palette lists it. */
export interface SearchHit {
  /** Unique across providers: the provider's id and the record's. */
  id: string;
  /** The record's title field. */
  label: string;
  /** The record's subtitle field (an enum by its value's label), when the provider names one and the record has it. */
  description?: string;
  /** The record's detail page. */
  href: string;
}

/** The fewest characters a search runs on: one character matches nearly every record. */
export const SEARCH_MIN_LENGTH = 2;
/** The list API's limit on its query. */
export const SEARCH_MAX_LENGTH = 80;
/** How many records each provider lists in the palette. */
export const SEARCH_HITS_PER_PROVIDER = 5;

/** The query the providers receive for what the person typed; null until it is long enough to search. */
export function searchQuery(typed: string): string | null {
  const q = typed.trim().slice(0, SEARCH_MAX_LENGTH);
  return q.length >= SEARCH_MIN_LENGTH ? q : null;
}

/** A detail route with its one `$param` filled with the record's id; null for a route that takes more than one. */
export function hitHref(to: string, id: string): string | null {
  const segments = to.split("/");
  if (segments.filter((s) => s.startsWith("$")).length !== 1) return null;
  return segments.map((s) => (s.startsWith("$") ? encodeURIComponent(id) : s)).join("/");
}

const textOf = (value: unknown) =>
  typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";

/**
 * A provider's rows as palette hits, in the list's order, at most `limit`; a row without its title is left out. An
 * enum subtitle shows its value's label through `labelOf`, and nothing when the value has none.
 */
export function hitsOf(
  provider: SearchProviderDef,
  rows: readonly Readonly<Record<string, unknown>>[],
  labelOf: (key: string) => string | null,
  limit: number = SEARCH_HITS_PER_PROVIDER,
): SearchHit[] {
  const subtitleOf = (row: Readonly<Record<string, unknown>>) => {
    if (!provider.subtitle) return "";
    const value = textOf(row[provider.subtitle]);
    if (!value || !provider.subtitleLabels) return value;
    return labelOf(`${provider.subtitleLabels}.${value}`) ?? "";
  };
  const hits: SearchHit[] = [];
  for (const row of rows) {
    if (hits.length >= limit) break;
    const label = textOf(row[provider.title]);
    const href = typeof row.id === "string" ? hitHref(provider.to, row.id) : null;
    if (!label || !href) continue;
    const description = subtitleOf(row);
    hits.push({
      id: `search:${provider.id}:${row.id as string}`,
      label,
      ...(description ? { description } : {}),
      href,
    });
  }
  return hits;
}

/** The sidebar page a path lives under: the page whose path is the longest that equals or starts it; none for "/". */
export function pageUnder<P extends { to: string }>(
  path: string,
  pages: readonly P[],
): P | undefined {
  const under = (page: string) => page !== "/" && (path === page || path.startsWith(`${page}/`));
  return pages.filter((p) => under(p.to)).sort((a, b) => b.to.length - a.to.length)[0];
}
