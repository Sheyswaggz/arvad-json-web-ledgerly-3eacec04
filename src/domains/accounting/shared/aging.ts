// Receivables by how late they are, and the money expected in by week from due dates. Days count in whole UTC
// days on the app's clock, so a figure never changes within a day.

export const BUCKETS = ["notDue", "d1to30", "d31to60", "d61to90", "d90plus"] as const;
export type Bucket = (typeof BUCKETS)[number];

const DAY = 86_400_000;
const dayOf = (ms: number) => Math.floor(ms / DAY);

/** Whole days past the due instant's day; zero or less while not yet due. */
export const daysPastDue = (dueAt: string, now: Date): number =>
  dayOf(now.getTime()) - dayOf(Date.parse(dueAt));

export function bucketOf(daysLate: number): Bucket {
  if (daysLate <= 0) return "notDue";
  if (daysLate <= 30) return "d1to30";
  if (daysLate <= 60) return "d31to60";
  if (daysLate <= 90) return "d61to90";
  return "d90plus";
}

export interface OpenItem {
  /** Whose debt it is. */
  customer: string;
  /** What is still owed, in minor units. */
  balance: number;
  /** When it falls due; null counts as due today. */
  dueAt: string | null;
}

export type BucketTotals = Record<Bucket, number>;
const zero = (): BucketTotals => ({
  notDue: 0,
  d1to30: 0,
  d31to60: 0,
  d61to90: 0,
  d90plus: 0,
});

export interface AgingRow {
  customer: string;
  buckets: BucketTotals;
  total: number;
}

/** Open balances per customer and bucket, the largest total first, and the totals across all of them. */
export function agingReport(
  items: readonly OpenItem[],
  now: Date,
): { rows: AgingRow[]; totals: BucketTotals; total: number } {
  const by = new Map<string, BucketTotals>();
  const totals = zero();
  for (const item of items) {
    if (item.balance <= 0) continue;
    const bucket = bucketOf(item.dueAt ? daysPastDue(item.dueAt, now) : 0);
    const own = by.get(item.customer) ?? zero();
    own[bucket] += item.balance;
    totals[bucket] += item.balance;
    by.set(item.customer, own);
  }
  const rows = [...by.entries()]
    .map(([customer, buckets]) => ({
      customer,
      buckets,
      total: BUCKETS.reduce((s, b) => s + buckets[b], 0),
    }))
    .sort((a, b) => b.total - a.total || (a.customer < b.customer ? -1 : 1));
  return { rows, totals, total: BUCKETS.reduce((s, b) => s + totals[b], 0) };
}

export interface ForecastWeek {
  /** The week's first day, ISO date. */
  start: string;
  /** Balances falling due in the week; the first week also holds everything already late. */
  expected: number;
  /** Of `expected`, the part already overdue. */
  late: number;
}

/** The next `weeks` weeks of expected receipts from due dates, starting today. */
export function cashForecast(items: readonly OpenItem[], now: Date, weeks = 6): ForecastWeek[] {
  const today = dayOf(now.getTime());
  const out = Array.from({ length: weeks }, (_, i) => ({
    start: new Date((today + i * 7) * DAY).toISOString().slice(0, 10),
    expected: 0,
    late: 0,
  }));
  for (const item of items) {
    if (item.balance <= 0) continue;
    const due = item.dueAt ? dayOf(Date.parse(item.dueAt)) : today;
    const week = due < today ? 0 : Math.floor((due - today) / 7);
    const slot = out[week];
    if (!slot) continue;
    slot.expected += item.balance;
    if (due < today) slot.late += item.balance;
  }
  return out;
}
