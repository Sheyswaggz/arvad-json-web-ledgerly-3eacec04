import { describe, expect, it } from "vitest";
import { onRoute, shortcutGroups } from "./shortcut-list";

const base = {
  shell: [
    { keys: "mod+k", label: "Open the command palette" },
    { keys: "?", label: "Show keyboard shortcuts" },
  ],
  palette: [{ section: "m.section", actions: [{ id: "m.new" }] }],
  allowed: (action: string) => action !== "m.secret",
  actionLabel: (action: string) => `label:${action}`,
  sectionTitle: (section: string) => `title:${section}`,
  pageOf: (path: string) => `on:${path}`,
  generalTitle: "General",
  otherTitle: "More actions",
};

describe("shortcutGroups", () => {
  it("lists the shell's shortcuts first, then each module shortcut under its action's palette section", () => {
    const groups = shortcutGroups({
      ...base,
      shortcuts: [
        { id: "m.other", keys: "e", action: "m.edit", scope: "/items/$itemId" },
        { id: "m.new", keys: "c", action: "m.new", scope: "global" },
      ],
    });
    expect(groups.map((g) => g.title)).toEqual(["General", "title:m.section", "More actions"]);
    expect(groups[1]!.rows).toEqual([{ id: "m.new", label: "label:m.new", keys: "c" }]);
    expect(groups[2]!.rows).toEqual([
      { id: "m.other", label: "label:m.edit", keys: "e", where: "on:/items/$itemId" },
    ]);
  });

  it("leaves out a shortcut whose action the person may not run", () => {
    const groups = shortcutGroups({
      ...base,
      shortcuts: [{ id: "m.secret", keys: "g s", action: "m.secret", scope: "global" }],
    });
    expect(groups.map((g) => g.id)).toEqual(["shell"]);
  });
});

describe("onRoute", () => {
  it("matches a route's params by segment", () => {
    expect(onRoute("/items/$itemId", "/items/it-1")).toBe(true);
    expect(onRoute("/items/$itemId", "/items/it-1/")).toBe(true);
    expect(onRoute("/items", "/items")).toBe(true);
  });

  it("refuses another page", () => {
    expect(onRoute("/items/$itemId", "/items")).toBe(false);
    expect(onRoute("/items/$itemId", "/notes/n-1")).toBe(false);
    expect(onRoute("/items", "/items/it-1")).toBe(false);
  });
});
