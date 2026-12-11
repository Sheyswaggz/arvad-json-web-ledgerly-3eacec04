// When a scheduled report goes out: daily at an hour, weekly on a weekday at an hour, or monthly on a day of the
// month at an hour, all in UTC. The delivery job runs every hour and sends each schedule whose latest slot has
// passed since it last went out (and since it was made), so a missed hour sends once, never twice.

export type Frequency = "daily" | "weekly" | "monthly";

/** The parts of a schedule its timing reads. */
export interface Timing {
  /** How often it goes out. */
  frequency: Frequency;
  /** 0 (Sunday) to 6, for weekly. */
  weekday: number;
  /** 1 to 28, for monthly. */
  monthDay: number;
  /** 0 to 23, UTC. */
  hour: number;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** The latest slot at or before `now`. */
export function lastSlot(s: Timing, now: Date): Date {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + s.hour * HOUR;
  switch (s.frequency) {
    case "daily":
      return new Date(today <= now.getTime() ? today : today - DAY);
    case "weekly": {
      const back = (now.getUTCDay() - s.weekday + 7) % 7;
      const slot = today - back * DAY;
      return new Date(slot <= now.getTime() ? slot : slot - 7 * DAY);
    }
    case "monthly": {
      const slot = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), s.monthDay) + s.hour * HOUR;
      return new Date(
        slot <= now.getTime()
          ? slot
          : Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, s.monthDay) + s.hour * HOUR,
      );
    }
  }
}

/** The first slot after `now`. */
export function nextSlot(s: Timing, now: Date): Date {
  const last = lastSlot(s, now);
  switch (s.frequency) {
    case "daily":
      return new Date(last.getTime() + DAY);
    case "weekly":
      return new Date(last.getTime() + 7 * DAY);
    case "monthly":
      return new Date(
        Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, s.monthDay) + s.hour * HOUR,
      );
  }
}

/** Whether an active schedule is due: its latest slot passed after it was made and after it last went out. */
export function isDue(
  s: Timing & { lastSentAt: Date | null; createdAt: Date },
  now: Date,
): boolean {
  const slot = lastSlot(s, now);
  if (slot.getTime() < s.createdAt.getTime()) return false;
  return s.lastSentAt === null || s.lastSentAt.getTime() < slot.getTime();
}
