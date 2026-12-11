// Date maths, ordering and grouping for ActivityFeed, kept free of React so it runs under Vitest in node.
// Every date is read in one time zone: the viewer's own unless the host passes `timeZone`.

const DAY_MS = 86_400_000;

/** An entry as far as ordering and grouping care. */
export interface Timed {
  /** When it happened, as an ISO 8601 string with an offset or `Z`. */
  at: string;
}

/** One day's entries (or every entry, keyed `all`, when the feed is not grouped). */
export interface FeedGroup<T> {
  /** The local calendar date as `YYYY-MM-DD`, or `all`. */
  key: string;
  entries: T[];
}

/** What the feed renders after ordering, the limit and grouping. */
export interface PreparedFeed<T> {
  groups: FeedGroup<T>[];
  /** Entries with a readable time, before the limit. */
  total: number;
  /** Entries left out by the limit. */
  hidden: number;
}

export interface PrepareOptions {
  groupBy: "day" | "none";
  /** Show at most this many entries, newest first. */
  limit?: number;
  timeZone?: string;
}

/** The calendar date of an instant in a time zone, as `YYYY-MM-DD`. */
export function dayKey(iso: string, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function keyToUtc(key: string): number {
  const [y = 0, m = 1, d = 1] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Whole calendar days from one `YYYY-MM-DD` to another; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((keyToUtc(to) - keyToUtc(from)) / DAY_MS);
}

/** Newest first; entries with the same time keep their input order; unreadable times are dropped. */
export function sortNewestFirst<T extends Timed>(entries: readonly T[]): T[] {
  return entries
    .map((entry) => ({ entry, time: Date.parse(entry.at) }))
    .filter(({ time }) => Number.isFinite(time))
    .sort((a, b) => b.time - a.time)
    .map(({ entry }) => entry);
}

/** Consecutive runs of the same local date; the input must already be ordered. */
export function groupByDay<T extends Timed>(
  entries: readonly T[],
  timeZone?: string,
): FeedGroup<T>[] {
  const groups: FeedGroup<T>[] = [];
  for (const entry of entries) {
    const key = dayKey(entry.at, timeZone);
    const last = groups.at(-1);
    if (last?.key === key) last.entries.push(entry);
    else groups.push({ key, entries: [entry] });
  }
  return groups;
}

/** Orders, limits and groups the entries the feed shows. */
export function prepareFeed<T extends Timed>(
  entries: readonly T[],
  { groupBy, limit, timeZone }: PrepareOptions,
): PreparedFeed<T> {
  const ordered = sortNewestFirst(entries);
  const max = limit === undefined ? ordered.length : Math.max(0, Math.floor(limit));
  const shown = ordered.slice(0, max);
  return {
    groups:
      groupBy === "day"
        ? groupByDay(shown, timeZone)
        : shown.length
          ? [{ key: "all", entries: shown }]
          : [],
    total: ordered.length,
    hidden: ordered.length - shown.length,
  };
}

export interface HeadingOptions {
  today: string;
  yesterday: string;
  locale: string;
}

/** "Today", "Yesterday", "Monday, November 23", or with the year when it is not the current one. */
export function dayHeading(
  key: string,
  todayKey: string,
  { today, yesterday, locale }: HeadingOptions,
): string {
  const offset = daysBetween(todayKey, key);
  if (offset === 0) return today;
  if (offset === -1) return yesterday;
  const sameYear = key.slice(0, 4) === todayKey.slice(0, 4);
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  }).format(new Date(keyToUtc(key)));
}

export interface RelativeOptions {
  locale: string;
  timeZone?: string;
  /** Said for anything within a minute either side of now. */
  justNow: string;
}

/**
 * "5 minutes ago", "3 hours ago", "yesterday", "2 weeks ago". Under an hour counts minutes and the same
 * calendar day counts hours; beyond that it counts calendar days in the time zone, so the words agree with
 * the day headings (an entry at 23:00 read at 01:00 is "yesterday", not "2 hours ago").
 */
export function relativeTime(
  at: string,
  now: string,
  { locale, timeZone, justNow }: RelativeOptions,
): string {
  const seconds = (Date.parse(at) - Date.parse(now)) / 1000;
  const abs = Math.abs(seconds);
  const sign = seconds < 0 ? -1 : 1;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (abs < 60) return justNow;
  if (abs < 3_600) return rtf.format(sign * Math.floor(abs / 60), "minute");
  const days = daysBetween(dayKey(now, timeZone), dayKey(at, timeZone));
  if (days === 0) return rtf.format(sign * Math.floor(abs / 3_600), "hour");
  const span = Math.abs(days);
  if (span < 7) return rtf.format(days, "day");
  if (span < 30) return rtf.format(sign * Math.floor(span / 7), "week");
  if (span < 365) return rtf.format(sign * Math.floor(span / 30), "month");
  return rtf.format(sign * Math.floor(span / 365), "year");
}

/** The time of day, "4:05 PM", for an entry under its day's heading. */
export function clockTime(at: string, locale: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    timeStyle: "short",
  }).format(new Date(at));
}

/** The full date and time, "Nov 23, 2026, 4:05 PM", shown on hover and focus. */
export function absoluteTime(at: string, locale: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(at));
}

/**
 * The time an entry shows. Under a day heading, entries from earlier days show the time of day, since the
 * heading already names the date; today's entries and an ungrouped feed show the relative time.
 */
export function entryTime(
  at: string,
  now: string,
  grouped: boolean,
  options: RelativeOptions,
): string {
  if (grouped && dayKey(at, options.timeZone) !== dayKey(now, options.timeZone))
    return clockTime(at, options.locale, options.timeZone);
  return relativeTime(at, now, options);
}
