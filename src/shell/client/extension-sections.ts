/** Where a section's read stands. */
export type SectionRead = "loading" | "error" | "ready";

/**
 * Whether a section another owner adds to a record page shows (research/ui-quality.md §4: a section has a heading
 * only with content): once its read answers with rows or offers the reader an action there, or when the read fails,
 * so its retry stays in reach. While the read loads the section waits, rather than showing a heading that may go.
 */
export function shownForRead(state: SectionRead, rows: number, offersAction = false): boolean {
  return state === "error" || (state === "ready" && (rows > 0 || offersAction));
}

/**
 * Each extension section's `useShown` answer for the record (null before it loads), true for a section without one.
 * The sections are fixed when the app is compiled, so every hook runs on every render in the same order.
 */
export function useSectionsShown<P>(
  sections: readonly { useShown?: (props: P | null) => boolean }[],
  props: P | null,
): boolean[] {
  return sections.map((section) => (section.useShown ? section.useShown(props) : true));
}
