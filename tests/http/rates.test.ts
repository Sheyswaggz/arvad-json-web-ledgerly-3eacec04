// The per-class API limits: a fixed window per client address, scaled by RATE_LIMIT_MULTIPLIER once a server sets it.
import { ORPCError } from "@orpc/server";
import { afterEach, describe, expect, it } from "vitest";
import { checkRate, setRateMultiplier } from "../../src/shell/server/rates";

/** How many calls in one window pass before the first refusal. */
function passes(client: string, at: number): number {
  for (let n = 0; n < 100_000; n++)
    try {
      checkRate("default", { client }, at);
    } catch (e) {
      expect(e).toBeInstanceOf(ORPCError);
      expect((e as ORPCError<string, unknown>).status).toBe(429);
      return n;
    }
  return Infinity;
}

afterEach(() => setRateMultiplier(1));

describe("checkRate", () => {
  it("lets 600 default calls a minute through per address, and opens again once the window has passed", () => {
    expect(passes("10.0.0.1", 1_000)).toBe(600);
    expect(passes("10.0.0.2", 1_000)).toBe(600);
    expect(passes("10.0.0.1", 61_000)).toBe(600);
  });

  it("scales every class by the multiplier the server sets, as the QA servers do for their one address", () => {
    setRateMultiplier(20);
    expect(passes("10.0.1.1", 1_000)).toBe(12_000);
    setRateMultiplier(0);
    expect(passes("10.0.1.2", 1_000)).toBe(600);
  });
});
