import { describe, expect, it } from "vitest";
import {
  absoluteTime,
  dayHeading,
  dayKey,
  daysBetween,
  entryTime,
  groupByDay,
  prepareFeed,
  relativeTime,
  sortNewestFirst,
} from "./feed";

const NY = "America/New_York";
const TOKYO = "Asia/Tokyo";
const en = { locale: "en-US", timeZone: "UTC", justNow: "just now" };
const entry = (id: string, at: string) => ({ id, at });
// ICU puts a narrow no-break space before AM and PM.
const spaced = (text: string) => text.replace(/\s/g, " ");

describe("dayKey", () => {
  it("reads the calendar date in the given time zone", () => {
    expect(dayKey("2026-11-27T03:30:00Z", "UTC")).toBe("2026-11-27");
    expect(dayKey("2026-11-27T03:30:00Z", NY)).toBe("2026-11-26");
    expect(dayKey("2026-11-26T16:00:00Z", TOKYO)).toBe("2026-11-27");
  });

  it("honours the offset written in the ISO string", () => {
    expect(dayKey("2026-11-26T23:30:00-05:00", "UTC")).toBe("2026-11-27");
  });
});

describe("daysBetween", () => {
  it("counts calendar days across months, years and a daylight-saving change", () => {
    expect(daysBetween("2026-11-27", "2026-11-26")).toBe(-1);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
  });
});

describe("sortNewestFirst", () => {
  it("orders by instant, not by string, and keeps ties in input order", () => {
    const sorted = sortNewestFirst([
      entry("a", "2026-11-27T09:00:00Z"),
      entry("b", "2026-11-27T10:00:00+02:00"),
      entry("c", "2026-11-27T12:00:00Z"),
      entry("d", "2026-11-27T09:00:00Z"),
    ]);
    expect(sorted.map((e) => e.id)).toEqual(["c", "a", "d", "b"]);
  });

  it("drops entries whose time cannot be read", () => {
    expect(
      sortNewestFirst([entry("a", "yesterday"), entry("b", "2026-11-27T09:00:00Z")]).map(
        (e) => e.id,
      ),
    ).toEqual(["b"]);
  });
});

describe("groupByDay", () => {
  const entries = [
    entry("late", "2026-11-27T04:30:00Z"),
    entry("midnight", "2026-11-27T00:00:00Z"),
    entry("before", "2026-11-26T23:59:00Z"),
  ];

  it("splits at midnight in UTC", () => {
    expect(groupByDay(entries, "UTC").map((g) => [g.key, g.entries.map((e) => e.id)])).toEqual([
      ["2026-11-27", ["late", "midnight"]],
      ["2026-11-26", ["before"]],
    ]);
  });

  it("splits at the viewer's local midnight, not UTC's", () => {
    expect(groupByDay(entries, NY).map((g) => [g.key, g.entries.map((e) => e.id)])).toEqual([
      ["2026-11-26", ["late", "midnight", "before"]],
    ]);
  });
});

describe("prepareFeed", () => {
  const entries = [
    entry("e3", "2026-11-25T10:00:00Z"),
    entry("e1", "2026-11-27T10:00:00Z"),
    entry("e4", "2026-11-24T10:00:00Z"),
    entry("e2", "2026-11-26T10:00:00Z"),
  ];

  it("keeps the newest entries up to the limit and counts the rest", () => {
    const feed = prepareFeed(entries, {
      groupBy: "none",
      limit: 2,
      timeZone: "UTC",
    });
    expect(feed.groups).toEqual([{ key: "all", entries: [entries[1], entries[3]] }]);
    expect(feed.total).toBe(4);
    expect(feed.hidden).toBe(2);
  });

  it("applies the limit before grouping by day", () => {
    const feed = prepareFeed(entries, {
      groupBy: "day",
      limit: 3,
      timeZone: "UTC",
    });
    expect(feed.groups.map((g) => g.key)).toEqual(["2026-11-27", "2026-11-26", "2026-11-25"]);
  });

  it("shows everything without a limit and nothing with a zero limit", () => {
    expect(prepareFeed(entries, { groupBy: "day", timeZone: "UTC" }).hidden).toBe(0);
    const none = prepareFeed(entries, { groupBy: "none", limit: 0 });
    expect(none.groups).toEqual([]);
    expect(none.hidden).toBe(4);
  });

  it("reports no groups and no total for an empty feed", () => {
    expect(prepareFeed([], { groupBy: "day" })).toEqual({
      groups: [],
      total: 0,
      hidden: 0,
    });
  });
});

describe("dayHeading", () => {
  const labels = { today: "Today", yesterday: "Yesterday", locale: "en-US" };

  it("names today and yesterday", () => {
    expect(dayHeading("2026-11-27", "2026-11-27", labels)).toBe("Today");
    expect(dayHeading("2026-11-26", "2026-11-27", labels)).toBe("Yesterday");
  });

  it("writes the weekday and date, with the year only when it differs", () => {
    expect(dayHeading("2026-11-23", "2026-11-27", labels)).toBe("Monday, November 23");
    expect(dayHeading("2025-12-31", "2026-01-02", labels)).toBe("Wednesday, December 31, 2025");
  });

  it("names yesterday across a year boundary", () => {
    expect(dayHeading("2025-12-31", "2026-01-01", labels)).toBe("Yesterday");
  });
});

describe("relativeTime", () => {
  const now = "2026-11-27T15:00:00Z";
  const at = (iso: string) => relativeTime(iso, now, en);

  it("says just now within a minute either side", () => {
    expect(at("2026-11-27T14:59:30Z")).toBe("just now");
    expect(at("2026-11-27T15:00:40Z")).toBe("just now");
  });

  it("counts whole minutes and hours, rounding down", () => {
    expect(at("2026-11-27T14:58:59Z")).toBe("1 minute ago");
    expect(at("2026-11-27T14:15:00Z")).toBe("45 minutes ago");
    expect(at("2026-11-27T13:01:00Z")).toBe("1 hour ago");
    expect(at("2026-11-27T05:00:00Z")).toBe("10 hours ago");
  });

  it("counts calendar days once the date differs", () => {
    expect(at("2026-11-26T23:00:00Z")).toBe("yesterday");
    expect(at("2026-11-24T16:00:00Z")).toBe("3 days ago");
    expect(at("2026-11-13T15:00:00Z")).toBe("2 weeks ago");
    expect(at("2026-08-27T15:00:00Z")).toBe("3 months ago");
    expect(at("2024-11-27T15:00:00Z")).toBe("2 years ago");
  });

  it("agrees with the day heading just after midnight", () => {
    const early = "2026-11-27T01:00:00Z";
    expect(relativeTime("2026-11-26T22:00:00Z", early, en)).toBe("yesterday");
    expect(relativeTime("2026-11-26T23:30:00Z", early, en)).toBe("yesterday");
    expect(relativeTime("2026-11-27T00:30:00Z", early, en)).toBe("30 minutes ago");
  });

  it("reads the calendar day in the viewer's time zone", () => {
    // 15:00Z is 10:00 in New York, so 04:00Z (23:00 the day before there) is yesterday.
    expect(relativeTime("2026-11-27T04:00:00Z", now, { ...en, timeZone: NY })).toBe("yesterday");
    expect(relativeTime("2026-11-27T04:00:00Z", now, en)).toBe("11 hours ago");
  });

  it("writes future times", () => {
    expect(at("2026-11-27T17:30:00Z")).toBe("in 2 hours");
    expect(at("2026-11-28T09:00:00Z")).toBe("tomorrow");
  });

  it("follows the locale", () => {
    expect(relativeTime("2026-11-24T16:00:00Z", now, { ...en, locale: "fr" })).toBe(
      "il y a 3 jours",
    );
  });
});

describe("entryTime", () => {
  const now = "2026-11-27T15:00:00Z";

  it("shows the time of day under an earlier day's heading", () => {
    expect(spaced(entryTime("2026-11-25T16:05:00Z", now, true, en))).toBe("4:05 PM");
  });

  it("shows the relative time for today and in an ungrouped feed", () => {
    expect(entryTime("2026-11-27T12:00:00Z", now, true, en)).toBe("3 hours ago");
    expect(entryTime("2026-11-25T16:05:00Z", now, false, en)).toBe("2 days ago");
  });
});

describe("absoluteTime", () => {
  it("writes the date and time in the time zone", () => {
    expect(spaced(absoluteTime("2026-11-27T15:05:00Z", "en-US", "UTC"))).toBe(
      "Nov 27, 2026, 3:05 PM",
    );
    expect(spaced(absoluteTime("2026-11-27T15:05:00Z", "en-US", TOKYO))).toBe(
      "Nov 28, 2026, 12:05 AM",
    );
  });
});
