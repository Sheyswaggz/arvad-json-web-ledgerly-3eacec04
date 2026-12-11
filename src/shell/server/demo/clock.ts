import { DEMO_NOW } from "../../../generated/config";

/** The demo clock: boots at the profile's fixed instant so fixture day offsets resolve the same on every run. */
export const DEMO_BOOT_INSTANT = Date.parse(DEMO_NOW);

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** The furthest one move of a session's clock may go, so one press never runs months of jobs. */
export const MAX_ADVANCE_DAYS = 7;
/** "Next morning" lands on this hour in UTC (the zone jobs are scheduled in), after the night's and early morning's jobs. */
export const MORNING_HOUR_UTC = 9;

/** How a visitor moves their session's clock forward through the demo tools. */
export type ClockStep = "next-morning" | "next-day";

/** Milliseconds from `now` to where `step` lands. */
export function stepMs(now: number, step: ClockStep): number {
  if (step === "next-day") return DAY;
  const morning = new Date(now);
  morning.setUTCHours(MORNING_HOUR_UTC, 0, 0, 0);
  return morning.getTime() > now ? morning.getTime() - now : morning.getTime() + DAY - now;
}

/**
 * The body of a clock move: a step, an exact number of seconds, or an instant to move to (`at`, ISO 8601, the QA
 * panel's); null when none is valid or the move is out of bounds.
 */
export function moveMs(now: number, body: unknown): number | null {
  const { step, seconds, at } = (body ?? {}) as {
    step?: unknown;
    seconds?: unknown;
    at?: unknown;
  };
  const ms =
    step === "next-morning" || step === "next-day"
      ? stepMs(now, step)
      : typeof seconds === "number" && Number.isFinite(seconds)
        ? seconds * 1000
        : typeof at === "string" && /^\d{4}-\d{2}-\d{2}T/.test(at)
          ? Date.parse(at) - now
          : NaN;
  return ms > 0 && ms <= MAX_ADVANCE_DAYS * DAY ? ms : null;
}

/** Something due at an instant on a session's clock: a scheduled job's run or a scripted step. */
export interface DueItem {
  at: number;
  /** The job or step id, reported back to the demo tools. */
  id: string;
  run: () => Promise<unknown>;
}

/** One item a move or catch-up ran, at its instant on the session's clock. */
export interface RanItem {
  id: string;
  at: string;
}

/** One demo session's clock and the work that falls due on it. */
export interface SessionClock {
  now(): number;
  /** Runs, in order and once each, every item due at or before the current reading. */
  catchUp(): Promise<RanItem[]>;
  /** Moves the clock forward by `ms`, reading each item's own instant while it runs; resolves with what ran. */
  advance(ms: number): Promise<RanItem[]>;
  /** Back to the boot instant with nothing run, as a fresh session; work in flight stops after its current item. */
  reset(): void;
}

export interface SessionClockOptions {
  /** `realtime`: the reading follows wall time from the session's start; `frozen`: it moves only through `advance`. */
  realtime: boolean;
  /** Items due in (after, until]; ties keep the order returned. */
  due: (after: number, until: number) => DueItem[];
  /** Wall time, for tests. */
  wallNow?: () => number;
}

/**
 * Every session starts at the boot instant on its own clock. Moves and catch-ups run one at a time, and
 * each item marks its instant done before the next starts, so no item runs twice and none is skipped.
 * The boot instant itself is due, so a scripted step at zero seconds runs as the session starts.
 */
export function createSessionClock({
  realtime,
  due,
  wallNow = Date.now,
}: SessionClockOptions): SessionClock {
  let startedAt = wallNow();
  let offset = 0;
  let doneUpTo = DEMO_BOOT_INSTANT - 1;
  let generation = 0;
  let tail: Promise<unknown> = Promise.resolve();
  let catchingUp: Promise<RanItem[]> | null = null;

  const now = () => DEMO_BOOT_INSTANT + offset + (realtime ? wallNow() - startedAt : 0);
  const moveTo = (at: number) => {
    const ahead = at - now();
    if (ahead > 0) offset += ahead;
  };
  const runUpTo = async (until: number, own: number): Promise<RanItem[]> => {
    const ran: RanItem[] = [];
    const items = due(doneUpTo, until)
      .map((item, order) => ({ item, order }))
      .sort((a, b) => a.item.at - b.item.at || a.order - b.order);
    for (const { item } of items) {
      if (generation !== own) return ran;
      moveTo(item.at);
      await item.run().catch((e: unknown) => console.error(`demo ${item.id} failed:`, e));
      if (generation !== own) return ran;
      doneUpTo = Math.max(doneUpTo, item.at);
      ran.push({ id: item.id, at: new Date(item.at).toISOString() });
    }
    if (generation === own) doneUpTo = Math.max(doneUpTo, until);
    return ran;
  };
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const result = tail.then(fn, fn);
    tail = result.catch(() => undefined);
    return result;
  };

  return {
    now,
    catchUp() {
      // A tick that finds a catch-up still running joins it instead of queueing another.
      catchingUp ??= serial(() => runUpTo(now(), generation)).finally(() => (catchingUp = null));
      return catchingUp;
    },
    advance(ms) {
      return serial(async () => {
        const own = generation;
        const target = now() + ms;
        const ran = await runUpTo(target, own);
        if (generation === own) moveTo(target);
        return ran;
      });
    },
    reset() {
      generation++;
      startedAt = wallNow();
      offset = 0;
      doneUpTo = DEMO_BOOT_INSTANT - 1;
    },
  };
}
