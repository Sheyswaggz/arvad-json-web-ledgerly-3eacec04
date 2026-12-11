import type { Bucket, RangePreset } from "./source";

// Periods, date buckets and age buckets, all in UTC so the server's SQL and the client's labels agree.

const DAY = 86_400_000;

const startOfDay = (d: Date) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

/** The first instant of the bucket holding `d`; weeks start on Monday, as Postgres `date_trunc` does. */
export function bucketStart(d: Date, bucket: Bucket): Date {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  switch (bucket) {
    case "day":
      return startOfDay(d);
    case "week": {
      const day = startOfDay(d);
      return new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * DAY);
    }
    case "month":
      return new Date(Date.UTC(y, m, 1));
    case "quarter":
      return new Date(Date.UTC(y, m - (m % 3), 1));
    case "year":
      return new Date(Date.UTC(y, 0, 1));
  }
}

/** The start of the bucket after the one starting at `start`. */
export function nextBucket(start: Date, bucket: Bucket): Date {
  const y = start.getUTCFullYear();
  const m = start.getUTCMonth();
  switch (bucket) {
    case "day":
      return new Date(start.getTime() + DAY);
    case "week":
      return new Date(start.getTime() + 7 * DAY);
    case "month":
      return new Date(Date.UTC(y, m + 1, 1));
    case "quarter":
      return new Date(Date.UTC(y, m + 3, 1));
    case "year":
      return new Date(Date.UTC(y + 1, 0, 1));
  }
}

/** A bucket's key: its first day as `YYYY-MM-DD`. */
export const bucketKey = (d: Date, bucket: Bucket) =>
  bucketStart(d, bucket).toISOString().slice(0, 10);

/** The most buckets one report draws; a longer span keeps its latest buckets. */
export const MAX_BUCKETS = 120;

/** Every bucket key from the first to the last, with none missing, so a line never skips an empty period. */
export function bucketKeys(first: string, last: string, bucket: Bucket): string[] {
  const end = new Date(`${last}T00:00:00Z`);
  const keys: string[] = [];
  for (
    let at = bucketStart(new Date(`${first}T00:00:00Z`), bucket);
    at <= end;
    at = nextBucket(at, bucket)
  )
    keys.push(at.toISOString().slice(0, 10));
  return keys.slice(-MAX_BUCKETS);
}

/** The window a preset counts, ending now; null for all time. */
export function rangeWindow(range: RangePreset, now: Date): { from: Date; to: Date } | null {
  const back = (days: number) => ({
    from: new Date(now.getTime() - days * DAY),
    to: now,
  });
  switch (range) {
    case "all":
      return null;
    case "last7":
      return back(7);
    case "last30":
      return back(30);
    case "last90":
      return back(90);
    case "last365":
      return back(365);
    case "thisMonth":
      return { from: bucketStart(now, "month"), to: now };
    case "thisQuarter":
      return { from: bucketStart(now, "quarter"), to: now };
    case "thisYear":
      return { from: bucketStart(now, "year"), to: now };
  }
}

/** The window of the same length just before, for the change against the previous period. */
export function previousWindow(window: { from: Date; to: Date }): {
  from: Date;
  to: Date;
} {
  const length = window.to.getTime() - window.from.getTime();
  return { from: new Date(window.from.getTime() - length), to: window.from };
}

/** An age dimension's bucket keys in order: dates still ahead, then each span of days past, then the rest. */
export function ageKeys(edges: readonly number[]): string[] {
  const keys = ["ahead"];
  let low = 1;
  for (const edge of edges) {
    keys.push(`${low}-${edge}`);
    low = edge + 1;
  }
  keys.push(`over-${edges.at(-1) ?? 0}`);
  return keys;
}

/** The instant each edge's days fall before `now`: a date at or after a cut is at most that many days past. */
export const ageCuts = (edges: readonly number[], now: Date) =>
  edges.map((e) => new Date(now.getTime() - e * DAY));
