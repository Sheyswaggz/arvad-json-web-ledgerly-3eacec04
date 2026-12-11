// Generated from the recipe and the definition's choices; do not edit.
export const stepperOptions = {
  "orientation": ["horizontal","vertical"],
} as const;

export type StepperOrientation = "horizontal" | "vertical";

export interface StepperVariantProps {
  /** horizontal: steps in a row, labels below (checkout, wide screens); vertical: steps in a column, labels beside (narrow screens, long descriptions). Default: horizontal. */
  orientation?: StepperOrientation;
}

export const stepperDefaults = {"orientation":"horizontal"} as const;

/** The root's class and data attributes for these variant props. */
export function stepperAttributes(props: StepperVariantProps): Record<string, string> {
  return {
    className: "ds-stepper",
    "data-orientation": props.orientation ?? stepperDefaults.orientation,
  };
}

/** Component-owned copy (English), from the recipe. */
export const stepperCopy = {"complete":"Completed","current":"Current step","upcoming":"Not started"} as const;

/** Slot class names. */
export const stepperSlots = {"root":"ds-stepper","step":"ds-stepper-step","indicator":"ds-stepper-indicator","indicatorCurrent":"ds-stepper-indicator-current","indicatorComplete":"ds-stepper-indicator-complete","connector":"ds-stepper-connector","connectorComplete":"ds-stepper-connector-complete","text":"ds-stepper-text","label":"ds-stepper-label","labelUpcoming":"ds-stepper-label-upcoming","labelCurrent":"ds-stepper-label-current","description":"ds-stepper-description"} as const;
