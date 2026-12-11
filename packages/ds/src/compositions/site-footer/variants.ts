// Generated from the recipe and the definition's choices; do not edit.
export const siteFooterOptions = {
  "variant": ["columns","mega","centered","minimal"],
  "surface": ["base","sunken","inverse","brand"],
} as const;

export type SiteFooterVariant = "columns" | "mega" | "centered" | "minimal";
export type SiteFooterSurface = "base" | "sunken" | "inverse" | "brand";

export interface SiteFooterVariantProps {
  /** columns: brand block and link columns; mega: a lead row with newsletter and app badges, then up to six columns; centered: the logo, one centred row of links, social links and the legal line; minimal: one legal line. Default: columns. */
  variant?: SiteFooterVariant;
  /** base: the page surface; sunken: the sunken surface; inverse: the inverse surface; brand: the brand band. Default: base. */
  surface?: SiteFooterSurface;
}

export const siteFooterDefaults = {"variant":"columns","surface":"base"} as const;

/** The root's class and data attributes for these variant props. */
export function siteFooterAttributes(props: SiteFooterVariantProps): Record<string, string> {
  return {
    className: "ds-site-footer",
    "data-variant": props.variant ?? siteFooterDefaults.variant,
    "data-surface": props.surface ?? siteFooterDefaults.surface,
  };
}

/** Component-owned copy (English), from the recipe. */
export const siteFooterCopy = {"footer":"Footer","social":"Follow us","apps":"Get the app","appStoreSmall":"Download on the","appStore":"App Store","googlePlaySmall":"Get it on","googlePlay":"Google Play","email":"Email address","subscribe":"Subscribe","subscribed":"Thanks. Check your inbox to confirm your subscription.","legal":"Legal"} as const;

/** Slot class names. */
export const siteFooterSlots = {"root":"ds-site-footer","inner":"ds-site-footer-inner","lead":"ds-site-footer-lead","top":"ds-site-footer-top","brand":"ds-site-footer-brand","tagline":"ds-site-footer-tagline","columns":"ds-site-footer-columns","column":"ds-site-footer-column","columnTitle":"ds-site-footer-column-title","columnList":"ds-site-footer-column-list","link":"ds-site-footer-link","legalLink":"ds-site-footer-legal-link","row":"ds-site-footer-row","extras":"ds-site-footer-extras","socialList":"ds-site-footer-social-list","socialLink":"ds-site-footer-social-link","storeList":"ds-site-footer-store-list","store":"ds-site-footer-store","storeIcon":"ds-site-footer-store-icon","storeText":"ds-site-footer-store-text","storeSmall":"ds-site-footer-store-small","storeName":"ds-site-footer-store-name","newsletter":"ds-site-footer-newsletter","newsletterTitle":"ds-site-footer-newsletter-title","newsletterForm":"ds-site-footer-newsletter-form","consent":"ds-site-footer-consent","status":"ds-site-footer-status","legal":"ds-site-footer-legal","legalText":"ds-site-footer-legal-text","legalLinks":"ds-site-footer-legal-links","legalEnd":"ds-site-footer-legal-end","logo":"ds-site-footer-logo","logoMark":"ds-site-footer-logo-mark","logoShape":"ds-site-footer-logo-shape","logoDetail":"ds-site-footer-logo-detail","logoName":"ds-site-footer-logo-name","showCompact":"ds-site-footer-show-compact","showMediumUp":"ds-site-footer-show-medium-up"} as const;
