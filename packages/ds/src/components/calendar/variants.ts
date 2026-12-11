// Generated from the recipe and the definition's choices; do not edit.
export const calendarOptions = {
} as const;


export interface CalendarVariantProps {
}

export const calendarDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function calendarAttributes(props: CalendarVariantProps): Record<string, string> {
  return {
    className: "ds-calendar",
  };
}

/** Component-owned copy (English), from the recipe. */
export const calendarCopy = {"previous":"Previous month","next":"Next month"} as const;

/** Slot class names. */
export const calendarSlots = {"root":"ds-calendar","header":"ds-calendar-header","heading":"ds-calendar-heading","viewport":"ds-calendar-viewport","grid":"ds-calendar-grid","weekday":"ds-calendar-weekday","cell":"ds-calendar-cell","cellToday":"ds-calendar-cell-today","cellUnavailable":"ds-calendar-cell-unavailable","cellOutside":"ds-calendar-cell-outside","error":"ds-calendar-error"} as const;
