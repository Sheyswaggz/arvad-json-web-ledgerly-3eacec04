// @vitest-environment jsdom
import { LONG_TITLE } from "@app/ds";
import { QueryClient } from "@tanstack/react-query";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cachedRow, RecordState, type RecordSkeleton } from "./RecordState";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LONG = "Draft the autumn catalogue with every supplier's corrections folded in";
const SHORT = "Order paper";

describe("cachedRow", () => {
  const LIST = ["probe", "items", "list"];
  const client = () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData([...LIST, { input: { q: "a" } }], {
      rows: [{ id: "i1", title: SHORT }],
    });
    queryClient.setQueryData([...LIST, { input: {} }], {
      rows: [{ id: "i2", title: LONG }],
    });
    queryClient.setQueryData(["probe", "items", "get", { input: { id: "i3" } }], {
      id: "i3",
      title: "Elsewhere",
    });
    queryClient.setQueryData(["other", "list"], [{ id: "i4", title: "Plain array" }]);
    queryClient.setQueryData(["paged", "list", { input: {} }, "infinite"], {
      pages: [
        { rows: [{ id: "i5", title: "First page" }] },
        { rows: [{ id: "i6", title: "Second page" }] },
      ],
      pageParams: [undefined, "c1"],
    });
    return queryClient;
  };

  it("finds the record's row in any list answer under the key", () => {
    const queryClient = client();
    expect(cachedRow<{ id: string; title: string }>(queryClient, LIST, "i1")?.title).toBe(SHORT);
    expect(cachedRow<{ id: string; title: string }>(queryClient, LIST, "i2")?.title).toBe(LONG);
    expect(cachedRow<{ id: string; title: string }>(queryClient, ["other"], "i4")?.title).toBe(
      "Plain array",
    );
    expect(cachedRow<{ id: string; title: string }>(queryClient, ["paged"], "i6")?.title).toBe(
      "Second page",
    );
  });

  it("finds nothing for an id no cached list holds, or an answer under another key", () => {
    const queryClient = client();
    expect(cachedRow(queryClient, LIST, "i3")).toBeUndefined();
    expect(cachedRow(queryClient, LIST, "missing")).toBeUndefined();
    expect(cachedRow(new QueryClient(), LIST, "i1")).toBeUndefined();
  });
});

describe("RecordState while the record loads", () => {
  let host: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  const pending = {
    data: undefined,
    isPending: true,
    isError: false,
    error: null,
    refetch: () => undefined,
  };
  const render = (title?: string, overrides: Partial<RecordSkeleton> = {}, withAction = true) => {
    const skeleton: RecordSkeleton = {
      breadcrumbs: [{ label: "Items", href: "/probe" }],
      sections: ["Labels"],
      ...(withAction ? { action: "Mark done" } : {}),
      facts: ["Status"],
      ...(title === undefined ? {} : { title }),
      ...overrides,
    };
    act(() =>
      root.render(
        createElement(RecordState<{ id: string }>, {
          query: pending,
          back: { label: "Back", href: "/probe" },
          skeleton,
          children: () => null,
        }),
      ),
    );
  };

  const trail = () =>
    [...host.querySelectorAll("nav li, nav a, nav [aria-current]")].map((n) =>
      n.textContent?.trim(),
    );
  const h1 = () => host.querySelector("h1")!;

  it("draws a known long title at once, in its own long room, with the trail ending in it", () => {
    expect(LONG.length).toBeGreaterThan(LONG_TITLE);
    render(LONG);
    expect(host.querySelector(".ds-detail")!.getAttribute("aria-busy")).toBe("true");
    expect(host.querySelector(".ds-detail")!.getAttribute("data-titleLength")).toBe("long");
    expect(h1().textContent).toBe(LONG);
    expect(h1().classList.contains("ds-visually-hidden")).toBe(false);
    expect(
      host.querySelector(".ds-detail-title-compact, .ds-detail-title-short, .ds-detail-title-cold"),
    ).toBeNull();
    expect(trail()).toContain(LONG);
  });

  it("draws a known short title in the regular room", () => {
    render(SHORT);
    expect(host.querySelector(".ds-detail")!.getAttribute("data-titleLength")).toBe("regular");
    expect(h1().textContent).toBe(SHORT);
  });

  it("keeps the template's default placeholder for an unknown title, the h1 naming the wait", () => {
    render();
    expect(host.querySelector(".ds-detail-title-cold")).not.toBeNull();
    expect(host.querySelector(".ds-detail-title-compact")).toBeNull();
    expect(h1().classList.contains("ds-visually-hidden")).toBe(true);
    expect(h1().textContent).not.toBe("");
    expect(trail()).not.toContain(LONG);
  });

  it("draws nothing under an unknown title, whose wrapping would move it", () => {
    const full = {
      price: { note: true },
      badge: true,
      summary: true,
      secondary: "Copy",
    };
    render(SHORT, full);
    expect(host.querySelector("aside")).not.toBeNull();
    expect(host.querySelectorAll("h2").length).toBe(1);
    render(undefined, full);
    expect(host.querySelector(".ds-detail-title-cold")).not.toBeNull();
    expect(host.querySelector("aside")).toBeNull();
    expect(host.querySelector("h2")).toBeNull();
    expect(host.querySelector(".ds-detail button")).toBeNull();
    expect(host.querySelectorAll(".ds-skeleton").length).toBe(
      host.querySelectorAll(".ds-detail-title-cold .ds-skeleton").length,
    );
  });

  it("holds the panel's price and the line under it as placeholders when the record leads with a price", () => {
    render(SHORT);
    const bare = host.querySelectorAll("aside .ds-skeleton").length;
    render(SHORT, { price: { note: true } });
    expect(host.querySelectorAll("aside .ds-skeleton").length).toBe(bare + 2);
    render(SHORT, { price: {} });
    expect(host.querySelectorAll("aside .ds-skeleton").length).toBe(bare + 1);
  });

  it("draws no panel action for a record that takes none, and no heading over an untitled section", () => {
    render(SHORT, { sections: [null, "Labels"] }, false);
    expect([...host.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(["Labels"]);
    expect(host.querySelector(".ds-detail button")).toBeNull();
    expect(host.querySelector("dl.ds-property-list")).not.toBeNull();
  });
});
