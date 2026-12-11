import { describe, expect, it } from "vitest";
import { absoluteTime, relativeTime } from "./time";

const NOW = "2026-10-15T09:00:00.000Z";
const ago = (seconds: number) => new Date(Date.parse(NOW) - seconds * 1000).toISOString();

describe("relativeTime", () => {
  it("reads under a minute either side as now", () => {
    expect(relativeTime(NOW, NOW)).toBe("now");
    expect(relativeTime(ago(59), NOW)).toBe("now");
    expect(relativeTime(ago(-30), NOW)).toBe("now");
  });

  it("counts whole minutes and hours elapsed", () => {
    expect(relativeTime(ago(60), NOW)).toBe("1 minute ago");
    expect(relativeTime(ago(25 * 60), NOW)).toBe("25 minutes ago");
    expect(relativeTime(ago(3 * 3600), NOW)).toBe("3 hours ago");
    expect(relativeTime(ago(23 * 3600 + 59 * 60), NOW)).toBe("23 hours ago");
  });

  it("names yesterday and last week in words", () => {
    expect(relativeTime(ago(26 * 3600), NOW)).toBe("yesterday");
    expect(relativeTime(ago(3 * 86_400), NOW)).toBe("3 days ago");
    expect(relativeTime(ago(8 * 86_400), NOW)).toBe("last week");
    expect(relativeTime(ago(15 * 86_400), NOW)).toBe("2 weeks ago");
  });

  it("moves to months and years past four weeks and twelve months", () => {
    expect(relativeTime(ago(45 * 86_400), NOW)).toBe("last month");
    expect(relativeTime(ago(400 * 86_400), NOW)).toBe("last year");
  });

  it("reads a future time ahead of the clock", () => {
    expect(relativeTime(ago(-2 * 3600), NOW)).toBe("in 2 hours");
    expect(relativeTime(ago(-30 * 3600), NOW)).toBe("tomorrow");
  });

  it("follows the locale", () => {
    expect(relativeTime(ago(26 * 3600), NOW, "fr")).toBe("hier");
  });
});

describe("absoluteTime", () => {
  it("formats the date and time in the given zone", () => {
    expect(absoluteTime("2026-10-15T06:05:00Z", "en-US", "UTC")).toBe("Oct 15, 2026, 6:05 AM");
  });
});
