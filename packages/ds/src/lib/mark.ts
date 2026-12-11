// The system's mark: one of three geometric shapes on a 24-unit grid, picked by the system name, so
// every build of a system draws the same mark. Pure data with no imports: the compiler copies this file
// into every package (src/lib/mark.ts), where the header's logo draws it, and an app's build draws its
// favicons and icons from the same paths and colour roles.

/** The grid every mark's paths are drawn on. */
export const MARK_VIEW_BOX = "0 0 24 24";

/** The colour role each path is painted in: the shape in the primary fill, the detail in the colour drawn on it. */
export const MARK_PAINT = { shape: "primary.fill", detail: "primary.onFill" } as const;

/** The three geometric marks; the system name picks one, so every system draws the same mark every build. */
export const MARKS = [
  {
    shape:
      "M8 2h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6Z",
    detail: "M7 17a10 10 0 0 1 10-10v10Z",
  },
  {
    shape: "M12 1.5a10.5 10.5 0 1 1 0 21 10.5 10.5 0 0 1 0-21Z",
    detail: "M6.8 15.1 15.1 6.8l2.1 2.1-8.3 8.3Z",
  },
  {
    shape: "M12 1.6 22.4 12 12 22.4 1.6 12Z",
    detail: "M12 8.2a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6Z",
  },
] as const;

export type Mark = (typeof MARKS)[number];

/** The mark a system name draws. */
export function markFor(name: string): Mark {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return MARKS[hash % MARKS.length];
}
