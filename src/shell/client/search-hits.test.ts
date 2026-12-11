import { describe, expect, it } from "vitest";
import type { SearchProviderDef } from "../api/registry-types";
import { hitHref, hitsOf, pageUnder, SEARCH_HITS_PER_PROVIDER, searchQuery } from "./search-hits";

const provider: SearchProviderDef = {
  id: "m.items",
  label: "m.search.items",
  list: ["m", "items", "list"],
  title: "title",
  subtitle: "owner",
  to: "/items/$itemId",
};
const LABELS: Record<string, string> = { "m.item.status.open": "Open" };
const labelOf = (key: string) => LABELS[key] ?? null;

describe("searchQuery", () => {
  it("searches from two characters, trimmed and cut to the list API's limit", () => {
    expect(searchQuery(" a ")).toBeNull();
    expect(searchQuery(" ab ")).toBe("ab");
    expect(searchQuery("x".repeat(120))).toHaveLength(80);
  });
});

describe("hitHref", () => {
  it("fills the route's one param with the encoded id", () => {
    expect(hitHref("/items/$itemId", "it 1")).toBe("/items/it%201");
  });

  it("refuses a route with more than one param or none", () => {
    expect(hitHref("/p/$workspace/items/$itemId", "x")).toBeNull();
    expect(hitHref("/items", "x")).toBeNull();
  });
});

describe("hitsOf", () => {
  it("lists rows by title with the subtitle, each opening its record", () => {
    expect(
      hitsOf(provider, [{ id: "a", title: "Write the brief", owner: "Ada" }], labelOf),
    ).toEqual([
      { id: "search:m.items:a", label: "Write the brief", description: "Ada", href: "/items/a" },
    ]);
  });

  it("leaves out rows without a title and stops at the limit", () => {
    const rows = [
      { id: "x", title: "" },
      ...Array.from({ length: 9 }, (_, i) => ({ id: `r${i}`, title: `Row ${i}` })),
    ];
    const hits = hitsOf(provider, rows, labelOf);
    expect(hits).toHaveLength(SEARCH_HITS_PER_PROVIDER);
    expect(hits[0]!.id).toBe("search:m.items:r0");
  });

  it("omits a missing subtitle", () => {
    expect(hitsOf(provider, [{ id: "a", title: "T", owner: null }], labelOf)[0]).not.toHaveProperty(
      "description",
    );
  });

  it("shows an enum subtitle by its value's label, and nothing for a value without one", () => {
    const byStatus = { ...provider, subtitle: "status", subtitleLabels: "m.item.status" };
    const [open, odd] = hitsOf(
      byStatus,
      [
        { id: "a", title: "A", status: "open" },
        { id: "b", title: "B", status: "stuck" },
      ],
      labelOf,
    );
    expect(open).toHaveProperty("description", "Open");
    expect(odd).not.toHaveProperty("description");
  });
});

describe("pageUnder", () => {
  const pages = [
    { to: "/", label: "Home" },
    { to: "/items", label: "Items" },
    { to: "/items/archive", label: "Archive" },
  ];

  it("finds the sidebar page a path lives under, the longest match first", () => {
    expect(pageUnder("/items/$itemId", pages)?.label).toBe("Items");
    expect(pageUnder("/items/archive/$itemId", pages)?.label).toBe("Archive");
    expect(pageUnder("/notes/$noteId", pages)).toBeUndefined();
  });

  it("never matches a page only by a shared prefix of letters", () => {
    expect(pageUnder("/itemsets/$id", pages)).toBeUndefined();
  });
});
