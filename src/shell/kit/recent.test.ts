import { describe, expect, it } from "vitest";
import { RECENT_LIMIT, recentRows, recentTitle } from "./recent";

const row = (n: number, extra: Record<string, unknown> = {}) => ({
  id: `it-${n}`,
  createdAt: `2026-10-${String(10 + n).padStart(2, "0")}T09:00:00.000Z`,
  ...extra,
});

describe("recentTitle", () => {
  it("reads the title, then the name, then the label, else the id", () => {
    expect(recentTitle({ id: "a", title: "Brief", name: "x" })).toBe("Brief");
    expect(recentTitle({ id: "a", name: "Ada" })).toBe("Ada");
    expect(recentTitle({ id: "a", label: "Urgent" })).toBe("Urgent");
    expect(recentTitle({ id: "a" })).toBe("a");
  });

  it("skips a blank title for the next field", () => {
    expect(recentTitle({ id: "a", title: "  ", name: "Ada" })).toBe("Ada");
  });
});

describe("recentRows", () => {
  it("keeps the list's order and stops at the limit", () => {
    const rows = Array.from({ length: 10 }, (_, i) => row(i, { title: `Item ${i}` }));
    const recent = recentRows(rows, "/items");
    expect(recent).toHaveLength(RECENT_LIMIT);
    expect(recent.map((r) => r.id)).toEqual(rows.slice(0, RECENT_LIMIT).map((r) => r.id));
  });

  it("opens each row at its detail under the list page, its id encoded", () => {
    expect(recentRows([row(1, { id: "a b" })], "/items")[0]).toMatchObject({
      href: "/items/a%20b",
    });
  });

  it("gives no link when the module has no list page", () => {
    expect(recentRows([row(1)], undefined)[0]).not.toHaveProperty("href");
  });

  it("leaves out rows without an id or a creation time", () => {
    expect(
      recentRows(
        [{ id: "", createdAt: "2026-10-01T00:00:00.000Z" }, { id: "x" }, row(2)],
        "/items",
      ).map((r) => r.id),
    ).toEqual(["it-2"]);
  });
});
