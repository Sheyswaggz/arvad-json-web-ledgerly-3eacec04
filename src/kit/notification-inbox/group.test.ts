import { describe, expect, it } from "vitest";
import { focusAfterMarkRead, groupNotifications, newestFirst, unreadCount } from "./group";

const item = (id: string, createdAt: string, read: boolean) => ({ id, createdAt, read });

const ITEMS = [
  item("a", "2026-10-14T08:00:00Z", true),
  item("b", "2026-10-15T08:30:00Z", false),
  item("c", "2026-10-13T12:00:00Z", false),
  item("d", "2026-10-15T07:00:00Z", true),
  item("e", "2026-10-15T08:55:00Z", false),
];

describe("groupNotifications", () => {
  it("puts unread items under New and read items under Earlier, each newest first", () => {
    const { unread, read } = groupNotifications(ITEMS);
    expect(unread.map((i) => i.id)).toEqual(["e", "b", "c"]);
    expect(read.map((i) => i.id)).toEqual(["d", "a"]);
  });

  it("leaves a group empty when no item belongs to it", () => {
    const allRead = ITEMS.map((i) => ({ ...i, read: true }));
    expect(groupNotifications(allRead).unread).toEqual([]);
    expect(groupNotifications(allRead).read).toHaveLength(5);
    expect(groupNotifications([])).toEqual({ unread: [], read: [] });
  });

  it("does not reorder its input", () => {
    const input = [...ITEMS];
    groupNotifications(input);
    expect(input).toEqual(ITEMS);
  });
});

describe("newestFirst", () => {
  it("orders equal times by id, whatever the input order", () => {
    const same = "2026-10-15T08:00:00Z";
    const forward = newestFirst([item("x", same, false), item("m", same, false)]);
    const backward = newestFirst([item("m", same, false), item("x", same, false)]);
    expect(forward.map((i) => i.id)).toEqual(["m", "x"]);
    expect(backward.map((i) => i.id)).toEqual(["m", "x"]);
  });

  it("compares instants, not strings, across offsets", () => {
    const ordered = newestFirst([
      item("utc", "2026-10-15T08:00:00Z", false),
      item("offset", "2026-10-15T10:30:00+02:00", false),
    ]);
    expect(ordered.map((i) => i.id)).toEqual(["offset", "utc"]);
  });
});

describe("unreadCount", () => {
  it("counts the unread items", () => {
    expect(unreadCount(ITEMS)).toBe(3);
    expect(unreadCount(ITEMS.map((i) => ({ ...i, read: true })))).toBe(0);
    expect(unreadCount([])).toBe(0);
  });
});

describe("focusAfterMarkRead", () => {
  const unread = ["e", "b", "c"];

  it("moves to the next unread row", () => {
    expect(focusAfterMarkRead(unread, "e")).toBe("b");
    expect(focusAfterMarkRead(unread, "b")).toBe("c");
  });

  it("moves to the previous unread row from the last one", () => {
    expect(focusAfterMarkRead(unread, "c")).toBe("b");
  });

  it("gives null when the row was the only unread one or is not unread", () => {
    expect(focusAfterMarkRead(["e"], "e")).toBeNull();
    expect(focusAfterMarkRead(unread, "a")).toBeNull();
  });
});
