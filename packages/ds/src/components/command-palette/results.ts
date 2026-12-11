// What the palette lists for a query: the recent items and every section before anything is typed; after
// that, each section's matching items, sections with none hidden. A section the app already matched to the
// query (a search on its server) is listed as it came.

/** One entry the palette matches on: its label, description and extra keywords. */
export interface Searchable {
  label: string;
  description?: string;
  keywords?: string[];
}

/** A titled group of entries. */
export interface SearchableSection<T extends Searchable> {
  id: string;
  title: string;
  items: T[];
  /** The app matched these items to the query itself; they are not filtered again. */
  matched?: boolean;
}

export interface ResultsInput<T extends Searchable, S extends SearchableSection<T>> {
  query: string;
  recent: T[];
  recentTitle: string;
  sections: S[];
  /** Whether a text contains the query (the locale-aware matcher). */
  contains: (text: string, query: string) => boolean;
}

/** The sections to show, in order; "recent" is the id of the recent group. */
export function resultsFor<T extends Searchable, S extends SearchableSection<T>>({
  query,
  recent,
  recentTitle,
  sections,
  contains,
}: ResultsInput<T, S>): SearchableSection<T>[] {
  const q = query.trim();
  if (!q) return [...(recent.length ? [{ id: "recent", title: recentTitle, items: recent }] : []), ...sections.filter((s) => s.items.length)];
  const match = (i: T) => [i.label, i.description ?? "", ...(i.keywords ?? [])].some((t) => contains(t, q));
  return sections.map((s) => (s.matched ? s : { ...s, items: s.items.filter(match) })).filter((s) => s.items.length);
}
