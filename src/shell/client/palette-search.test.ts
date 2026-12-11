import { describe, expect, it, vi } from "vitest";
import type { SearchProviderDef } from "../api/registry-types";
import { searchSections, type ProviderResult } from "./palette-search";

const provider = (id: string): SearchProviderDef => ({
  id,
  label: `${id}.heading`,
  list: [id, "list"],
  title: "title",
  to: `/${id}/$id`,
});
const TEXT = {
  title: (p: SearchProviderDef) => `Heading ${p.id}`,
  searching: (source: string) => `Searching ${source}`,
  failed: (source: string) => `Couldn't search ${source}`,
  retry: "Try again",
};
const sections = (results: ProviderResult[], onOpen = vi.fn()) =>
  searchSections([provider("a"), provider("b")], results, TEXT, () => null, onOpen);

describe("searchSections", () => {
  it("marks every provider's section matched, so the palette lists its hits as the server matched them", () => {
    const out = sections([
      { state: "done", rows: [{ id: "r1", title: "Quarterly brief" }] },
      { state: "pending" },
    ]);
    expect(out.map((s) => [s.id, s.matched])).toEqual([
      ["search:a", true],
      ["search:b", true],
    ]);
    // The palette matches nothing itself: no keywords carry the query into the hits.
    expect(out.flatMap((s) => s.items).every((i) => i.keywords === undefined)).toBe(true);
  });

  it("lists the hits, each opening its record", () => {
    const onOpen = vi.fn();
    const [hits] = sections(
      [
        { state: "done", rows: [{ id: "r 1", title: "Quarterly brief" }] },
        { state: "done", rows: [] },
      ],
      onOpen,
    );
    expect(hits?.title).toBe("Heading a");
    expect(hits?.items.map((i) => i.label)).toEqual(["Quarterly brief"]);
    hits?.items[0]?.onAction?.();
    expect(onOpen).toHaveBeenCalledWith("/a/r%201");
  });

  it("says a provider is still searching, and offers to search again after a failure", () => {
    const retry = vi.fn();
    const out = sections([{ state: "pending" }, { state: "error", retry }]);
    expect(out.map((s) => s.items.map((i) => i.label))).toEqual([
      ["Searching Heading a"],
      ["Couldn't search Heading b"],
    ]);
    expect(out[1]?.items[0]?.description).toBe("Try again");
    out[1]?.items[0]?.onAction?.();
    expect(retry).toHaveBeenCalledOnce();
  });

  it("leaves out a provider that found nothing, so the palette's empty state shows when none did", () => {
    expect(
      sections([
        { state: "done", rows: [] },
        { state: "done", rows: [] },
      ]),
    ).toEqual([]);
  });

  it("takes a provider with no answer yet as searching", () => {
    expect(searchSections([provider("a")], [], TEXT, () => null, vi.fn())[0]?.items[0]?.id).toBe(
      "search:a:pending",
    );
  });
});
