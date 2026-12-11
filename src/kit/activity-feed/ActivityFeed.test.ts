// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ActivityFeed, type ActivityFeedEntry } from "./ActivityFeed";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const AT = "2026-03-02T10:00:00.000Z";
const entry = (id: string, extra: Partial<ActivityFeedEntry>): ActivityFeedEntry => ({
  id,
  actor: "Ada Okafor",
  summary: "completed",
  at: AT,
  ...extra,
});

describe("ActivityFeed kind badge", () => {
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
  const render = (entries: ActivityFeedEntry[], density?: "compact" | "comfortable") =>
    act(() =>
      root.render(
        createElement(ActivityFeed, {
          entries,
          now: AT,
          groupBy: "none",
          density,
        }),
      ),
    );

  const badges = () => [...host.querySelectorAll(".ds-avatar-badge")];

  it("names a labelled badge on the actor's avatar as an image, and hides an unlabelled one", () => {
    render([
      entry("a", {
        kind: {
          icon: "check-circle",
          tone: "neutral",
          label: "Item completed",
        },
      }),
      entry("b", { kind: { icon: "plus", tone: "primary" } }),
    ]);
    const [named, plain] = badges();
    expect(named!.getAttribute("role")).toBe("img");
    expect(named!.getAttribute("aria-label")).toBe("Item completed");
    expect(named!.querySelector("svg")).not.toBeNull();
    expect(plain!.getAttribute("role")).toBeNull();
    expect(plain!.getAttribute("aria-hidden")).toBe("true");
    expect(plain!.querySelector("svg")).not.toBeNull();
    // The avatar stays decorative: the sentence names the person, so only the badge carries a name.
    const [labelled, unlabelled] = [...host.querySelectorAll(".ds-avatar")];
    expect(labelled!.getAttribute("role")).toBeNull();
    expect(labelled!.getAttribute("aria-label")).toBeNull();
    expect(labelled!.getAttribute("aria-hidden")).toBeNull();
    expect(unlabelled!.getAttribute("aria-hidden")).toBe("true");
  });

  it("draws each badge in its kind's tone, a completion in success, and neutral when the kind names none", () => {
    render([
      entry("a", {
        kind: { icon: "check-circle", tone: "success", label: "Item completed" },
      }),
      entry("b", { kind: { icon: "plus", tone: "primary" } }),
      entry("c", { kind: { icon: "edit" } }),
      entry("d", { actor: null, kind: { icon: "check-circle", tone: "success" } }),
    ]);
    expect(
      [...host.querySelectorAll(".ds-avatar")].map((a) => a.getAttribute("data-badgeTone")),
    ).toEqual(["success", "primary", "neutral"]);
    expect(badges()).toHaveLength(3);
    expect(host.querySelector(".kit-activity-feed-system")!.getAttribute("data-tone")).toBe(
      "success",
    );
  });

  it("names the system mark by the kind when no person acted, and draws no badge in compact density", () => {
    render([
      entry("a", {
        actor: null,
        kind: { icon: "check-circle", label: "Item completed" },
      }),
    ]);
    const mark = host.querySelector(".kit-activity-feed-system")!;
    expect(mark.getAttribute("role")).toBe("img");
    expect(mark.getAttribute("aria-label")).toBe("Item completed");
    expect(host.querySelector(".ds-avatar")).toBeNull();
    render([entry("a", { kind: { icon: "check-circle", label: "Item completed" } })], "compact");
    expect(badges()).toHaveLength(0);
    const avatar = host.querySelector(".ds-avatar")!;
    expect(avatar.getAttribute("data-size")).toBe("sm");
    expect(avatar.getAttribute("data-badgeTone")).toBe("none");
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
  });
});
