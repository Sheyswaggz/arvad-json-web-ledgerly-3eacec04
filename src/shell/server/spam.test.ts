import { describe, expect, it } from "vitest";
import { SPAM_MIN_FILL_MS, spamGuardInput, spamVerdict } from "./spam";

describe("spamVerdict", () => {
  it("passes a person's send: the hidden field empty, after the least fill time", () => {
    expect(spamVerdict({ trap: "", elapsedMs: SPAM_MIN_FILL_MS })).toBe("pass");
  });
  it("catches a filled hidden field and a send faster than a person types", () => {
    expect(spamVerdict({ trap: "https://spam.example", elapsedMs: 60_000 })).toBe("trap");
    expect(spamVerdict({ trap: "", elapsedMs: SPAM_MIN_FILL_MS - 1 })).toBe("fast");
  });
  it("refuses a guard of the wrong form before any handler runs", () => {
    expect(spamGuardInput.safeParse({ trap: "", elapsedMs: -1 }).success).toBe(false);
    expect(spamGuardInput.safeParse({ trap: "" }).success).toBe(false);
  });
});
