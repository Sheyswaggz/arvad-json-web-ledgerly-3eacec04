// Generated from the recipe and the definition's choices; do not edit.
export const skeletonOptions = {
  "shape": ["text","block","circle","button","fill"],
  "animation": ["pulse"],
} as const;

export type SkeletonShape = "text" | "block" | "circle" | "button" | "fill";
export type SkeletonAnimation = "pulse";

export interface SkeletonVariantProps {
  /** text: lines of text in a type role; the last of several lines is shorter; block: media at 16:9; circle: an avatar; button: a button; fill: fills the box its parent sizes: an image frame, an avatar, a chart's plot area. Default: text. */
  shape?: SkeletonShape;
  /** pulse: a slow pulse. Default: pulse. */
  animation?: SkeletonAnimation;
}

export const skeletonDefaults = {"shape":"text","animation":"pulse"} as const;

/** The root's class and data attributes for these variant props. */
export function skeletonAttributes(props: SkeletonVariantProps): Record<string, string> {
  return {
    className: "ds-skeleton",
    "data-shape": props.shape ?? skeletonDefaults.shape,
    "data-animation": props.animation ?? skeletonDefaults.animation,
  };
}

/** Component-owned copy (English), from the recipe. */
export const skeletonCopy = {} as const;

/** Slot class names. */
export const skeletonSlots = {"root":"ds-skeleton","row":"ds-skeleton-row","line":"ds-skeleton-line","rowDisplayLg":"ds-skeleton-row-display-lg","lineDisplayLg":"ds-skeleton-line-display-lg","rowDisplayMd":"ds-skeleton-row-display-md","lineDisplayMd":"ds-skeleton-line-display-md","rowDisplaySm":"ds-skeleton-row-display-sm","lineDisplaySm":"ds-skeleton-line-display-sm","rowHeadlineLg":"ds-skeleton-row-headline-lg","lineHeadlineLg":"ds-skeleton-line-headline-lg","rowHeadlineMd":"ds-skeleton-row-headline-md","lineHeadlineMd":"ds-skeleton-line-headline-md","rowHeadlineSm":"ds-skeleton-row-headline-sm","lineHeadlineSm":"ds-skeleton-line-headline-sm","rowTitleLg":"ds-skeleton-row-title-lg","lineTitleLg":"ds-skeleton-line-title-lg","rowTitleMd":"ds-skeleton-row-title-md","lineTitleMd":"ds-skeleton-line-title-md","rowTitleSm":"ds-skeleton-row-title-sm","lineTitleSm":"ds-skeleton-line-title-sm","rowBodyLg":"ds-skeleton-row-body-lg","lineBodyLg":"ds-skeleton-line-body-lg","rowBodyMd":"ds-skeleton-row-body-md","lineBodyMd":"ds-skeleton-line-body-md","rowBodySm":"ds-skeleton-row-body-sm","lineBodySm":"ds-skeleton-line-body-sm","rowLabelLg":"ds-skeleton-row-label-lg","lineLabelLg":"ds-skeleton-line-label-lg","rowLabelMd":"ds-skeleton-row-label-md","lineLabelMd":"ds-skeleton-line-label-md","rowLabelSm":"ds-skeleton-row-label-sm","lineLabelSm":"ds-skeleton-line-label-sm","rowCaption":"ds-skeleton-row-caption","lineCaption":"ds-skeleton-line-caption","rowOverline":"ds-skeleton-row-overline","lineOverline":"ds-skeleton-line-overline","rowCode":"ds-skeleton-row-code","lineCode":"ds-skeleton-line-code","lineLong":"ds-skeleton-line-long","lineHalf":"ds-skeleton-line-half","lineShort":"ds-skeleton-line-short","lastLine":"ds-skeleton-last-line"} as const;
