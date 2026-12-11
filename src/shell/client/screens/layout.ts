import type { Region, RegionId, ScreenSpec, ScreenTemplateId, Section } from "./spec";

/** Each template's regions, top to bottom (spec/screens.ts SCREEN_TEMPLATES). */
export const TEMPLATE_REGIONS: Record<ScreenTemplateId, { regions: readonly RegionId[] }> = {
  overview: { regions: ["summary", "alerts", "main", "side"] },
  collection: { regions: ["summary", "main"] },
  feed: { regions: ["lead", "main"] },
};

/** A region of the screen in template order, with the index its first section takes. */
export interface PlacedRegion {
  id: RegionId;
  region: Region;
  /** The first section's index; a block takes none. */
  first: number;
}

/**
 * The screen's regions in its template's order, each section numbered top to bottom across the screen: the index
 * its URL state sits under (`s<index>.`). A segmented section's body shares its index. A region the template does not
 * hold is left out (the definition's rules refuse it before it compiles).
 */
export function placeRegions(screen: Pick<ScreenSpec, "template" | "regions">): PlacedRegion[] {
  let next = 0;
  return TEMPLATE_REGIONS[screen.template].regions.flatMap((id) => {
    const region = screen.regions.find((r) => r.region === id);
    if (!region) return [];
    const first = next;
    if (region.holds === "sections") next += region.sections.length;
    return [{ id, region, first }];
  });
}

/** The sections of a screen, each with its index. */
export function sectionsOf(
  screen: Pick<ScreenSpec, "template" | "regions">,
): { index: number; section: Section }[] {
  return placeRegions(screen).flatMap(({ region, first }) =>
    region.holds === "sections"
      ? region.sections.map((section, i) => ({ index: first + i, section }))
      : [],
  );
}
