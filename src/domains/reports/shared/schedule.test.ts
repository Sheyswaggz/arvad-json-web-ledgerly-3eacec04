import { describe, expect, it } from "vitest";
import { isDue, lastSlot, nextSlot, type Timing } from "./schedule";

const at = (iso: string) => new Date(iso);
const weekly: Timing = { frequency: "weekly", weekday: 1, monthDay: 1, hour: 8 };

describe("slots", () => {
  it("finds the latest and next slot of each frequency", () => {
    // 2026-11-30 is a Monday.
    expect(lastSlot(weekly, at("2026-11-30T09:00:00Z")).toISOString()).toBe(
      "2026-11-30T08:00:00.000Z",
    );
    expect(lastSlot(weekly, at("2026-11-30T07:00:00Z")).toISOString()).toBe(
      "2026-11-23T08:00:00.000Z",
    );
    expect(nextSlot(weekly, at("2026-11-30T09:00:00Z")).toISOString()).toBe(
      "2026-12-07T08:00:00.000Z",
    );
    const daily: Timing = { ...weekly, frequency: "daily", hour: 17 };
    expect(lastSlot(daily, at("2026-11-30T09:00:00Z")).toISOString()).toBe(
      "2026-11-29T17:00:00.000Z",
    );
    const monthly: Timing = { ...weekly, frequency: "monthly", monthDay: 15 };
    expect(lastSlot(monthly, at("2026-11-30T09:00:00Z")).toISOString()).toBe(
      "2026-11-15T08:00:00.000Z",
    );
    expect(nextSlot(monthly, at("2026-11-30T09:00:00Z")).toISOString()).toBe(
      "2026-12-15T08:00:00.000Z",
    );
    expect(lastSlot(monthly, at("2026-11-10T09:00:00Z")).toISOString()).toBe(
      "2026-10-15T08:00:00.000Z",
    );
  });
});

describe("isDue", () => {
  const made = at("2026-11-01T00:00:00Z");
  it("is due once a slot passes after it was made and after it last went out", () => {
    expect(
      isDue({ ...weekly, lastSentAt: null, createdAt: made }, at("2026-11-30T08:30:00Z")),
    ).toBe(true);
    expect(
      isDue(
        { ...weekly, lastSentAt: at("2026-11-30T08:01:00Z"), createdAt: made },
        at("2026-11-30T09:00:00Z"),
      ),
    ).toBe(false);
    expect(
      isDue(
        { ...weekly, lastSentAt: at("2026-11-23T08:01:00Z"), createdAt: made },
        at("2026-11-30T09:00:00Z"),
      ),
    ).toBe(true);
  });

  it("does not send a slot that passed before the schedule was made", () => {
    expect(
      isDue(
        { ...weekly, lastSentAt: null, createdAt: at("2026-11-30T08:30:00Z") },
        at("2026-11-30T09:00:00Z"),
      ),
    ).toBe(false);
  });

  it("sends a missed slot once, not once per missed hour", () => {
    const sent = at("2026-11-30T10:00:00Z");
    expect(
      isDue({ ...weekly, lastSentAt: sent, createdAt: made }, at("2026-11-30T11:00:00Z")),
    ).toBe(false);
  });
});
