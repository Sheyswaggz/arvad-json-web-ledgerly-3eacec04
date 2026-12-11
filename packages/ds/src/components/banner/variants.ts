// Generated from the recipe and the definition's choices; do not edit.
export const bannerOptions = {
  "tone": ["info","success","warning","danger","brand"],
} as const;

export type BannerTone = "info" | "success" | "warning" | "danger" | "brand";

export interface BannerVariantProps {
  /** info: news that affects the whole product, such as scheduled maintenance; success: an account-wide change finished, such as a plan upgrade; warning: an account problem coming soon, such as a trial ending; danger: an account problem now, such as a failed payment or an outage; brand: an announcement or offer in the brand colour. Default: info. */
  tone?: BannerTone;
}

export const bannerDefaults = {"tone":"info"} as const;

/** The root's class and data attributes for these variant props. */
export function bannerAttributes(props: BannerVariantProps): Record<string, string> {
  return {
    className: "ds-banner",
    "data-tone": props.tone ?? bannerDefaults.tone,
  };
}

/** Component-owned copy (English), from the recipe. */
export const bannerCopy = {"dismiss":"Dismiss","info":"Information","success":"Success","warning":"Warning","danger":"Error","brand":"Announcement"} as const;

/** Slot class names. */
export const bannerSlots = {"root":"ds-banner","icon":"ds-banner-icon","content":"ds-banner-content","title":"ds-banner-title","body":"ds-banner-body","action":"ds-banner-action","dismiss":"ds-banner-dismiss"} as const;
