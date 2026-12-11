// Generated from the recipe and the definition's choices; do not edit.
export const detailOptions = {
  "bar": ["shown","none"],
  "titleLength": ["regular","long"],
} as const;

export type DetailBar = "shown" | "none";
export type DetailTitleLength = "regular" | "long";

export interface DetailVariantProps {
  /** shown: the page shows the sticky action bar below the expanded breakpoint, so the panel's action is hidden there; none: no action bar; the panel's action shows at every width. Default: none. */
  bar?: DetailBar;
  /** regular: the title in headline.lg at every width; long: a title over LONG_TITLE characters: title.lg below the expanded breakpoint, so it takes fewer lines on phones and tablets. Default: regular. */
  titleLength?: DetailTitleLength;
}

export const detailDefaults = {"bar":"none","titleLength":"regular"} as const;

/** The root's class and data attributes for these variant props. */
export function detailAttributes(props: DetailVariantProps): Record<string, string> {
  return {
    className: "ds-detail",
    "data-bar": props.bar ?? detailDefaults.bar,
    "data-titleLength": props.titleLength ?? detailDefaults.titleLength,
  };
}

/** Component-owned copy (English), from the recipe. */
export const detailCopy = {"overview":"Overview","titlePlaceholder":"Placeholder for a long title while it loads, as long as the longest titles a detail page usually has.","titlePlaceholderShort":"A short title loads","keyFacts":"Key facts","rating":"Rated {rating} out of 5","reviews":"{count} reviews","loading":"Loading details"} as const;

/** Slot class names. */
export const detailSlots = {"root":"ds-detail","heading":"ds-detail-heading","header":"ds-detail-header","meta":"ds-detail-meta","layout":"ds-detail-layout","main":"ds-detail-main","aside":"ds-detail-aside","panel":"ds-detail-panel","cta":"ds-detail-cta","bar":"ds-detail-bar","summary":"ds-detail-summary","section":"ds-detail-section","titleCompact":"ds-detail-title-compact","titleShort":"ds-detail-title-short","titleCold":"ds-detail-title-cold","titleReserve":"ds-detail-title-reserve","titleReserveWaiting":"ds-detail-title-reserve-waiting"} as const;
