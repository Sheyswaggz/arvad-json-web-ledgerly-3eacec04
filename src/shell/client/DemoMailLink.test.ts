// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DemoMailLink } from "./DemoMailLink";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("DemoMailLink", () => {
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

  const render = (unread: number) =>
    act(() => root.render(createElement(DemoMailLink, { unread })));
  const counts = () => [...host.querySelectorAll("a .ds-badge")];

  it("holds the count's room, hidden, while nothing is unread", () => {
    render(0);
    expect(counts()).toHaveLength(1);
    expect(counts()[0]!.classList.contains("shell-demo-mail-count-held")).toBe(true);
  });

  it("draws the count in the same place once mail is unread, named by what it counts", () => {
    render(0);
    render(2);
    expect(counts()).toHaveLength(1);
    expect(counts()[0]!.classList.contains("shell-demo-mail-count-held")).toBe(false);
    expect(host.querySelector("a")!.textContent).toContain("2");
  });
});
