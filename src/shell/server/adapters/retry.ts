/**
 * The wait before each retry of a failed webhook delivery: 30 s, 2 min, 10 min, 1 h, 6 h, then 24 h. A delivery
 * is tried once and then once after each wait, seven attempts over about 31 hours, and then marked failed.
 */
export const WEBHOOK_RETRY_DELAYS_MS: readonly number[] = [
  30_000, 120_000, 600_000, 3_600_000, 21_600_000, 86_400_000,
];

/** How long a claimed delivery stays claimed: a process that stops mid-attempt frees it for another after this. */
export const DELIVERY_LEASE_MS = 120_000;

/** One try at delivering an outbox message. */
export interface DeliveryAttempt {
  /** When the try started, ISO 8601. */
  at: string;
  /** The receiver's HTTP status, when it answered. */
  status?: number;
  /** Why the try failed without an answer (timeout, refused address), when it did. */
  error?: string;
}

/** The delivery record an outbox row of a retrying adapter keeps beside its message. */
export interface DeliveryRecord {
  /** `pending` until a try succeeds (`delivered`) or the tries run out or the address is refused (`failed`). */
  state: "pending" | "delivered" | "failed";
  /** Every try so far, oldest first. */
  attempts: DeliveryAttempt[];
  /** When the next try is due, ISO 8601; null once the record is settled. */
  nextAt: string | null;
}

/** The record after one more try: delivered, due again after the next wait, or failed once the waits run out. */
export function afterAttempt(
  record: DeliveryRecord,
  attempt: DeliveryAttempt,
  outcome: "delivered" | "retry" | "permanent",
  delays: readonly number[],
): DeliveryRecord {
  const attempts = [...record.attempts, attempt];
  if (outcome === "delivered") return { state: "delivered", attempts, nextAt: null };
  const wait = outcome === "retry" ? delays[attempts.length - 1] : undefined;
  if (wait === undefined) return { state: "failed", attempts, nextAt: null };
  return {
    state: "pending",
    attempts,
    nextAt: new Date(Date.parse(attempt.at) + wait).toISOString(),
  };
}
