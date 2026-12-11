import { z } from "zod";

// The spam guard every public write passes before its handler runs: a field only bots fill, and a least time between
// the page opening and the send that no person beats. A send that trips either is answered as accepted and stored
// nowhere, so a bot learns nothing; the public-write rate class limits each address besides.

/** The least time, in milliseconds, between a public form opening and its send. */
export const SPAM_MIN_FILL_MS = 1_500;

/** What the client's spam trap sends with a public write. */
export const spamGuardInput = z.strictObject({
  trap: z.string().max(200).describe("The field only bots fill; a person leaves it empty"),
  elapsedMs: z
    .int()
    .min(0)
    .max(86_400_000)
    .describe("Milliseconds from the page opening to the send"),
});
export type SpamGuard = z.infer<typeof spamGuardInput>;

/** Whether a send passes the guard: `trap` when the hidden field holds text, `fast` when it came too soon. */
export function spamVerdict(guard: SpamGuard): "pass" | "trap" | "fast" {
  if (guard.trap.trim() !== "") return "trap";
  if (guard.elapsedMs < SPAM_MIN_FILL_MS) return "fast";
  return "pass";
}
