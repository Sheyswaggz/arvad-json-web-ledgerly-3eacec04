// Generated from the recipe and the definition's choices; do not edit.
export const siteHeaderOptions = {
  "variant": ["standard","centered-logo","stacked","mega","search-first","minimal","app-bar","immersive","contextual"],
  "scroll": ["static","sticky","hide-on-scroll-down","elevate-on-scroll","condense"],
  "surface": ["base","raised","brand","inverse","frosted"],
  "phase": ["rest","scrolled","hidden"],
  "mode": ["page","inline"],
} as const;

export type SiteHeaderVariant = "standard" | "centered-logo" | "stacked" | "mega" | "search-first" | "minimal" | "app-bar" | "immersive" | "contextual";
export type SiteHeaderScroll = "static" | "sticky" | "hide-on-scroll-down" | "elevate-on-scroll" | "condense";
export type SiteHeaderSurface = "base" | "raised" | "brand" | "inverse" | "frosted";
export type SiteHeaderPhase = "rest" | "scrolled" | "hidden";
export type SiteHeaderMode = "page" | "inline";

export interface SiteHeaderVariantProps {
  /** standard: logo start, primary navigation, utility and account at the end; centered-logo: navigation and utilities split around a centred logo; stacked: a thin meta bar above the main bar; mega: primary navigation opens full-width panels of link groups; search-first: the search field takes the centre; minimal: logo and one exit action only (auth, checkout); app-bar: back, page title and page actions (signed-in apps); immersive: transparent over a hero with a scrim, solid after scrolling; contextual: a selection count and bulk actions while selecting. Default: standard. */
  variant?: SiteHeaderVariant;
  /** static: scrolls away with the page; sticky: stays at the top; hide-on-scroll-down: hides while scrolling down; returns on scroll up and on focus; elevate-on-scroll: stays and gains a shadow once the page scrolls; condense: stays and shrinks to a compact height. Default: sticky. */
  scroll?: SiteHeaderScroll;
  /** base: the page surface; raised: the raised surface; brand: the brand band; inverse: the inverse surface; frosted: a translucent blurred surface (solid where transparency is reduced). Default: base. */
  surface?: SiteHeaderSurface;
  /** rest: at the top of the page; scrolled: the page has scrolled; hidden: hidden while scrolling down. Default: rest. */
  phase?: SiteHeaderPhase;
  /** page: on a page; inline: in the page flow (documentation). Default: page. */
  mode?: SiteHeaderMode;
}

export const siteHeaderDefaults = {"variant":"standard","scroll":"sticky","surface":"base","phase":"rest","mode":"page"} as const;

/** The root's class and data attributes for these variant props. */
export function siteHeaderAttributes(props: SiteHeaderVariantProps): Record<string, string> {
  return {
    className: "ds-site-header",
    "data-variant": props.variant ?? siteHeaderDefaults.variant,
    "data-scroll": props.scroll ?? siteHeaderDefaults.scroll,
    "data-surface": props.surface ?? siteHeaderDefaults.surface,
    "data-phase": props.phase ?? siteHeaderDefaults.phase,
    "data-mode": props.mode ?? siteHeaderDefaults.mode,
  };
}

/** Component-owned copy (English), from the recipe. */
export const siteHeaderCopy = {"back":"Back","moreOptions":"More options","account":"Account","clearSelection":"Clear selection","selected":"{count} selected","step":"Step {step} of {steps}","view":"View","searchShortcut":"⌘K","pages":"Pages","links":"Links","header":"Site"} as const;

/** Slot class names. */
export const siteHeaderSlots = {"root":"ds-site-header","scrim":"ds-site-header-scrim","meta":"ds-site-header-meta","metaInner":"ds-site-header-meta-inner","metaEnd":"ds-site-header-meta-end","bar":"ds-site-header-bar","barInner":"ds-site-header-bar-inner","start":"ds-site-header-start","center":"ds-site-header-center","primary":"ds-site-header-primary","end":"ds-site-header-end","navScroll":"ds-site-header-nav-scroll","navList":"ds-site-header-nav-list","navItem":"ds-site-header-nav-item","mega":"ds-site-header-mega","title":"ds-site-header-title","count":"ds-site-header-count","searchButton":"ds-site-header-search-button","searchIcon":"ds-site-header-search-icon","searchText":"ds-site-header-search-text","searchTextWide":"ds-site-header-search-text-wide","searchKey":"ds-site-header-search-key","searchField":"ds-site-header-search-field","badgeAnchor":"ds-site-header-badge-anchor","badge":"ds-site-header-badge","avatarButton":"ds-site-header-avatar-button","subnav":"ds-site-header-subnav","below":"ds-site-header-below","belowInner":"ds-site-header-below-inner","drawerExtras":"ds-site-header-drawer-extras","drawerGroup":"ds-site-header-drawer-group","drawerGroupTitle":"ds-site-header-drawer-group-title","drawerList":"ds-site-header-drawer-list","logo":"ds-site-header-logo","logoMark":"ds-site-header-logo-mark","logoShape":"ds-site-header-logo-shape","logoDetail":"ds-site-header-logo-detail","logoName":"ds-site-header-logo-name","showCompact":"ds-site-header-show-compact","showMedium":"ds-site-header-show-medium","showExpanded":"ds-site-header-show-expanded","showMediumUp":"ds-site-header-show-medium-up","showUpToMedium":"ds-site-header-show-up-to-medium","showCompactExpanded":"ds-site-header-show-compact-expanded","showWide":"ds-site-header-show-wide","hideWide":"ds-site-header-hide-wide"} as const;
