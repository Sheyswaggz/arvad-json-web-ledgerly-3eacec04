import { ORPCError } from "@orpc/server";
import type { RuntimeContext } from "./runtime";

export type RateClass = "default" | "auth" | "public-write";

/** Requests per minute per client address; scaled by RATE_LIMIT_MULTIPLIER (QA's browsers share one address). */
const LIMITS: Record<RateClass, number> = { default: 600, auth: 10, "public-write": 30 };
const WINDOW_MS = 60_000;
let multiplier = 1;
const hits = new Map<string, { start: number; count: number }>();

export function setRateMultiplier(m: number) {
  multiplier = Math.max(1, m);
}

/** A fixed window per client address and class, in process memory (one instance; several need shared storage). */
export function checkRate(
  rate: RateClass,
  rt: Pick<RuntimeContext, "client">,
  wallNow = Date.now(),
) {
  const key = `${rate} ${rt.client}`;
  const entry = hits.get(key);
  if (!entry || wallNow - entry.start >= WINDOW_MS) hits.set(key, { start: wallNow, count: 1 });
  else if (++entry.count > LIMITS[rate] * multiplier)
    throw new ORPCError("TOO_MANY_REQUESTS", { message: "rate-limited" });
  if (hits.size > 10_000)
    for (const [k, v] of hits) if (wallNow - v.start >= WINDOW_MS) hits.delete(k);
}
