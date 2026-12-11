// Generated from the recipe and the definition's choices; do not edit.
export const carouselOptions = {
} as const;


export interface CarouselVariantProps {
}

export const carouselDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function carouselAttributes(props: CarouselVariantProps): Record<string, string> {
  return {
    className: "ds-carousel",
  };
}

/** Component-owned copy (English), from the recipe. */
export const carouselCopy = {"carousel":"Carousel","slide":"Slide","position":"{index} of {count}","previous":"Previous slide","next":"Next slide"} as const;

/** Slot class names. */
export const carouselSlots = {"root":"ds-carousel","viewport":"ds-carousel-viewport","slide":"ds-carousel-slide","controls":"ds-carousel-controls","counter":"ds-carousel-counter"} as const;
