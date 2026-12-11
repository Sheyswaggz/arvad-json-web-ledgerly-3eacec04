const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/**
 * "3 hours ago", "yesterday", "last week", against the app's clock `now`. Each unit counts whole units
 * elapsed, so 23 hours 50 minutes reads "23 hours ago" rather than rounding up to "24 hours ago"; under a
 * minute either side reads "now".
 */
export function relativeTime(iso: string, now: string, locale = "en-US"): string {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const seconds = (Date.parse(iso) - Date.parse(now)) / 1000;
  for (const [unit, size] of UNITS) {
    const whole = Math.trunc(seconds / size);
    if (whole !== 0) return format.format(whole, unit);
  }
  return format.format(0, "second");
}

/** The absolute date and time ("Oct 15, 2026, 6:00 AM") shown on hover and read after the relative time. */
export function absoluteTime(iso: string, locale = "en-US", timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(iso));
}
