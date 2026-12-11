import { describe, expect, it } from "vitest";
import type { ActionEntry } from "../api/registry-types";
import { dashboardActions, entitled, headerChoice, pageKey } from "./header-actions";

const PAGES = {
  "/items": [],
  "/items/$itemId": ["m.new", "m.export", "m.open"],
  "/items/$itemId/edit": [],
};
const all = () => true;

describe("headerChoice", () => {
  it("offers a page's first action as the primary and the next as the one secondary", () => {
    expect(headerChoice(PAGES, "/items/$itemId", all)).toEqual({
      primary: "m.new",
      secondary: "m.export",
    });
  });

  it("reads an index route's full path without its trailing slash", () => {
    expect(pageKey("/items/")).toBe("/items");
    expect(pageKey("/")).toBe("/");
    expect(headerChoice(PAGES, "/items/$itemId/", all)).toEqual({
      primary: "m.new",
      secondary: "m.export",
    });
  });

  it("offers none on a page the registry does not list, and on no page at all", () => {
    expect(headerChoice(PAGES, "/dashboard", all)).toEqual({});
    expect(headerChoice(PAGES, "/settings", all)).toEqual({});
    expect(headerChoice(PAGES, null, all)).toEqual({});
  });

  it("offers none on a page that draws its own primary", () => {
    expect(headerChoice(PAGES, "/items", all)).toEqual({});
    expect(headerChoice(PAGES, "/items/$itemId/edit/", all)).toEqual({});
  });

  it("gives a gated action's place to the next one", () => {
    expect(headerChoice(PAGES, "/items/$itemId", (id) => id !== "m.new")).toEqual({
      primary: "m.export",
      secondary: "m.open",
    });
    expect(headerChoice(PAGES, "/items/$itemId", (id) => id === "m.open")).toEqual({
      primary: "m.open",
    });
    expect(headerChoice(PAGES, "/items/$itemId", () => false)).toEqual({});
  });
});

describe("dashboardActions", () => {
  const registry = {
    topBar: ["m.new"],
    palette: [{ actions: [{ id: "m.new" }, { id: "m.open" }, { id: "m.export" }] }],
  };

  it("leads with the first action the person may run and rows the rest from two", () => {
    expect(dashboardActions(registry, all)).toEqual({
      primary: "m.new",
      row: ["m.open", "m.export"],
    });
    expect(dashboardActions(registry, (id) => id !== "m.new")).toEqual({
      primary: "m.open",
      row: [],
    });
    expect(dashboardActions(registry, () => false)).toEqual({ primary: undefined, row: [] });
  });
});

describe("entitled", () => {
  const access = { "m.items.export": { entitlement: "m.bulk" }, "m.items.open": {} };
  const api = (path: string[]): ActionEntry => ({
    id: "m.export",
    label: "m.export.label",
    icon: "download",
    kind: "api",
    api: path,
  });

  it("holds an API action to its API's entitlement", () => {
    expect(entitled(api(["m", "items", "export"]), access, [])).toBe(false);
    expect(entitled(api(["m", "items", "export"]), access, ["m.bulk"])).toBe(true);
    expect(entitled(api(["m", "items", "open"]), access, [])).toBe(true);
  });

  it("asks nothing of a navigate or dialog action", () => {
    expect(
      entitled(
        { id: "m.open", label: "m.open.label", icon: "list", kind: "navigate", to: "/items" },
        access,
        [],
      ),
    ).toBe(true);
    expect(
      entitled(
        { id: "m.new", label: "m.new.label", icon: "plus", kind: "dialog", dialog: "m.newItem" },
        access,
        [],
      ),
    ).toBe(true);
  });
});
