import {
  getLocalTimeZone,
  toCalendarDate,
  fromDate,
  type CalendarDate,
} from "@internationalized/date";

let offsetMs = 0;

/** Called with each runtime answer, so the client reads the mode's clock (the demo clock in demo mode). */
export function syncAppClock(serverNowIso: string) {
  offsetMs = Date.parse(serverNowIso) - Date.now();
}

export function appNow(): Date {
  return new Date(Date.now() + offsetMs);
}

export function appToday(): CalendarDate {
  return toCalendarDate(fromDate(appNow(), getLocalTimeZone()));
}
