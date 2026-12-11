// Generated from the recipe and the definition's choices; do not edit.
export const ratingInputOptions = {
} as const;


export interface RatingInputVariantProps {
}

export const ratingInputDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function ratingInputAttributes(props: RatingInputVariantProps): Record<string, string> {
  return {
    className: "ds-rating-input",
  };
}

/** Component-owned copy (English), from the recipe. */
export const ratingInputCopy = {"star":"{value} of {max} stars"} as const;

/** Slot class names. */
export const ratingInputSlots = {"root":"ds-rating-input","label":"ds-rating-input-label","stars":"ds-rating-input-stars","star":"ds-rating-input-star","starIcon":"ds-rating-input-star-icon","starEmpty":"ds-rating-input-star-empty","starFill":"ds-rating-input-star-fill"} as const;
