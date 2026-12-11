// Generated from the recipe and the definition's choices; do not edit.
export const imageOptions = {
  "ratio": ["auto","square","landscape","wide","portrait"],
  "sizing": ["fill","intrinsic"],
  "fit": ["cover","contain"],
  "placeholder": ["pulse"],
  "corner": ["image","none","full"],
} as const;

export type ImageRatio = "auto" | "square" | "landscape" | "wide" | "portrait";
export type ImageSizing = "fill" | "intrinsic";
export type ImageFit = "cover" | "contain";
export type ImagePlaceholder = "pulse";
export type ImageCorner = "image" | "none" | "full";

export interface ImageVariantProps {
  /** auto: the picture's own ratio; square: 1:1, for thumbnails and logos; landscape: 4:3, for product photos; wide: 16:9, for course and video thumbnails; portrait: 3:4, for people and book covers. Default: wide. */
  ratio?: ImageRatio;
  /** fill: fills its container's width; intrinsic: keeps the width attribute or the picture's own width. Default: fill. */
  sizing?: ImageSizing;
  /** cover: crops to fill the frame; contain: shows the whole picture inside the frame (logos). Default: cover. */
  fit?: ImageFit;
  /** pulse: the pending frame pulses. Default: pulse. */
  placeholder?: ImagePlaceholder;
  /** image: the system's image corner; none: square, inside cards whose corner already clips; full: a circle or pill. Default: image. */
  corner?: ImageCorner;
}

export const imageDefaults = {"ratio":"wide","sizing":"fill","fit":"cover","placeholder":"pulse","corner":"image"} as const;

/** The root's class and data attributes for these variant props. */
export function imageAttributes(props: ImageVariantProps): Record<string, string> {
  return {
    className: "ds-image",
    "data-ratio": props.ratio ?? imageDefaults.ratio,
    "data-sizing": props.sizing ?? imageDefaults.sizing,
    "data-fit": props.fit ?? imageDefaults.fit,
    "data-placeholder": props.placeholder ?? imageDefaults.placeholder,
    "data-corner": props.corner ?? imageDefaults.corner,
  };
}

/** Component-owned copy (English), from the recipe. */
export const imageCopy = {"loading":"Loading image"} as const;

/** Slot class names. */
export const imageSlots = {"root":"ds-image"} as const;
