import { t, type MessageKey } from "../../../shell/api/client";

const WEEKDAYS: readonly MessageKey[] = [
  "reports.weekday.0",
  "reports.weekday.1",
  "reports.weekday.2",
  "reports.weekday.3",
  "reports.weekday.4",
  "reports.weekday.5",
  "reports.weekday.6",
];

/** A weekday's name, 0 being Sunday. */
export const weekdayLabel = (day: number) => t(WEEKDAYS[day] ?? "reports.weekday.1");
