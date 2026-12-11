import { useCallback } from "react";
import { useScreenHost } from "./context";

/** A section's URL state key: `s<index>.<key>`, as the screen route's search schema names it. */
export const sectionKey = (index: number, key: string) => `s${index}.${key}`;

/**
 * URL state under `s<index>.<key>`, typed by the component manifest's `search` schema. The screen route's schema
 * defaults every key, so a cold load reads the default; a write replaces the history entry, so Back leaves the screen.
 */
export function useSectionSearch<T>(index: number, key: string): [T, (v: T) => void] {
  const { search } = useScreenHost();
  const full = sectionKey(index, key);
  const write = useCallback((v: T) => search.write(full, v), [search, full]);
  return [search.read(full) as T, write];
}
