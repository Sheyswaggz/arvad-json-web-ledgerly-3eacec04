import type { DurationUnit, WidgetDef } from "../api/registry-types";
import { moneyFormat } from "./money";

const SECONDS: Record<DurationUnit, number> = { seconds: 1, minutes: 60, hours: 3600, days: 86400 };
const unit = (name: "second" | "minute" | "hour") =>
  new Intl.NumberFormat("en-US", {
    style: "unit",
    unit: name,
    unitDisplay: "short",
    maximumFractionDigits: 0,
  });
const HOUR = unit("hour");
const MINUTE = unit("minute");
const SECOND = unit("second");
const PERCENT = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });

/**
 * A length of time held in `stored` units as a person reads it: hours and minutes from an hour up ("3 hr, 20 min"),
 * minutes from a minute up, else seconds.
 */
export function durationFormat(stored: DurationUnit): (n: number) => string {
  return (n) => {
    const total = Math.round(Math.abs(n) * SECONDS[stored]);
    const sign = n < 0 ? "-" : "";
    if (total >= 3600) {
      const minutesInAll = Math.round(total / 60);
      const hours = Math.floor(minutesInAll / 60);
      const minutes = minutesInAll % 60;
      return (
        sign + (minutes ? `${HOUR.format(hours)}, ${MINUTE.format(minutes)}` : HOUR.format(hours))
      );
    }
    if (total >= 60) return sign + MINUTE.format(Math.round(total / 60));
    return sign + SECOND.format(total);
  };
}

/** How a stat's figure prints, by its source's `aggregate.show`: money, a duration, a percentage, else a plain number. */
export function statFormat(w: Pick<WidgetDef, "money" | "show" | "unit">): (n: number) => string {
  if (w.money) return moneyFormat(w.money);
  if (w.show === "duration") return durationFormat(w.unit ?? "minutes");
  if (w.show === "percent") return (n) => PERCENT.format(n / 100);
  return (n) => n.toLocaleString("en-US");
}
