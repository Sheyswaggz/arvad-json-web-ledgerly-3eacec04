// @vitest-environment jsdom
import { act, createElement, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CommandPalette, type CommandSection } from "@app/ds";
import { usePaletteState } from "./palette-state";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// jsdom lays nothing out; the palette's results box watches its size.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

/** The palette as the frame drives it: the frame holds the query, and the record hits arrive already matched. */
function Harness({
  report,
}: {
  report: (query: string, setQuery: (query: string) => void) => void;
}) {
  const palette = usePaletteState();
  useEffect(() => {
    report(palette.query, palette.setQuery);
  }, [report, palette.query, palette.setQuery]);
  const sections: CommandSection[] = [
    ...(palette.query.trim().length >= 2
      ? [
          {
            id: "search:items",
            title: "Items",
            matched: true,
            items: [{ id: "it-1", label: "Quarterly brief" }],
          },
        ]
      : []),
    {
      id: "shell.go",
      title: "Go to",
      items: [
        { id: "go:dashboard", label: "Dashboard" },
        { id: "go:notes", label: "Write notes" },
      ],
    },
  ];
  return createElement(CommandPalette, {
    frame: "inline",
    query: palette.query,
    onQueryChange: palette.setQuery,
    sections,
    label: "Search",
  });
}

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

const input = () => host.querySelector("input")!;
const labels = () =>
  [...host.querySelectorAll('[role="menuitem"]')].map((el) => el.textContent?.trim());
function type(text: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(input(), text);
    input().dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("the frame's command palette", () => {
  it("hands what is typed to the frame, which adds the hits its providers matched", () => {
    const seen: string[] = [];
    act(() => root.render(createElement(Harness, { report: (query) => seen.push(query) })));
    expect(labels()).toEqual(["Dashboard", "Write notes"]);
    type("wri");
    expect(seen.at(-1)).toBe("wri");
    expect(input().value).toBe("wri");
    // The hit's title holds no "wri" (the server matched another field): listed as it came. The pages are filtered.
    expect(labels()).toEqual(["Quarterly brief", "Write notes"]);
  });

  it("clears the field when the frame clears the query", () => {
    let setQuery: (query: string) => void = () => undefined;
    const report = (_query: string, set: (query: string) => void) => {
      setQuery = set;
    };
    act(() => root.render(createElement(Harness, { report })));
    type("brief");
    expect(labels()).toEqual(["Quarterly brief"]);
    act(() => setQuery(""));
    expect(input().value).toBe("");
    expect(labels()).toEqual(["Dashboard", "Write notes"]);
  });
});
