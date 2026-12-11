import { describe, expect, it } from "vitest";
import type { ActionEntry } from "../../api/registry-types";
import { pressOf } from "./ActionButton";
import { blockTree, descriptorProps } from "./BlockRenderer";
import { aggregateFormat, aggregateStateOf, fillPath, listInputOf, listStateOf } from "./data";
import { placeRegions, sectionsOf } from "./layout";
import type { ListSourceEntry, OutputEntry, ScreenRegistry } from "./registry";
import { presenceOf } from "./SectionFrame";
import { slotPresence } from "./ScreenHost";
import type { BlockNode, ListSection, ScreenSpec } from "./spec";
import { valueView } from "./values";

const label = (key: string, params?: Record<string, string>) =>
  params ? `${key}(${Object.values(params).join(",")})` : key;
const people = new Map([["u1", "Ada Okafor"]]);
const view = (output: OutputEntry, value: unknown) => valueView(output, value, label, people);

describe("valueView", () => {
  it("draws an enum value with its label and tone, a neutral one as text, never the raw value", () => {
    const status: OutputEntry = {
      kind: "status",
      label: "crm.deal.status",
      values: {
        open: { label: "crm.deal.status.open", tone: "neutral" },
        lost: { label: "crm.deal.status.lost", tone: "danger" },
      },
    };
    expect(view(status, "lost")).toEqual({
      draw: "status",
      label: "crm.deal.status.lost",
      tone: "danger",
    });
    expect(view(status, "open")).toEqual({
      draw: "status",
      label: "crm.deal.status.open",
      tone: "neutral",
    });
    expect(view(status, "archived")).toEqual({ draw: "none" });
  });

  it("formats figures: money in its currency below its minor digits, percent, duration in its unit", () => {
    expect(
      view(
        {
          kind: "money",
          label: "x",
          money: { currency: "USD", minorDigits: 2 },
        },
        1240050,
      ),
    ).toEqual({
      draw: "figure",
      text: "$12,400.50",
    });
    expect(
      view(
        {
          kind: "money",
          label: "x",
          money: { currency: "USD", minorDigits: 0 },
        },
        12400,
      ),
    ).toEqual({
      draw: "figure",
      text: "$12,400",
    });
    expect(view({ kind: "number", label: "x" }, 1234.5)).toEqual({
      draw: "figure",
      text: "1,234.5",
    });
    expect(view({ kind: "percent", label: "x" }, 42)).toEqual({
      draw: "figure",
      text: "42%",
    });
    expect(view({ kind: "duration", label: "x", unit: "hours" }, 3)).toEqual({
      draw: "figure",
      text: "3 hr",
    });
    expect(view({ kind: "money", label: "x" }, 5)).toEqual({ draw: "none" });
  });

  it("names people from the workspace, reads times, links by their title, tags and booleans from copy", () => {
    expect(view({ kind: "person", label: "x" }, "u1")).toEqual({
      draw: "person",
      name: "Ada Okafor",
    });
    expect(view({ kind: "person", label: "x" }, "u9")).toEqual({
      draw: "none",
    });
    expect(view({ kind: "datetime", label: "x" }, "2026-03-02T10:00:00.000Z")).toEqual({
      draw: "time",
      iso: "2026-03-02T10:00:00.000Z",
      withTime: true,
    });
    expect(view({ kind: "date", label: "x" }, "not a date")).toEqual({
      draw: "none",
    });
    expect(view({ kind: "link", label: "x" }, { id: "c1", title: "Northwind" })).toEqual({
      draw: "text",
      text: "Northwind",
    });
    expect(view({ kind: "link", label: "x" }, "c1")).toEqual({ draw: "none" });
    expect(view({ kind: "tags", label: "x" }, ["a", "b", "c", "d"])).toEqual({
      draw: "text",
      text: "shell.screen.tagsMore(a, b,2)",
    });
    expect(view({ kind: "tags", label: "x" }, ["a"])).toEqual({
      draw: "text",
      text: "a",
    });
    expect(view({ kind: "boolean", label: "x" }, false)).toEqual({
      draw: "text",
      text: "shell.screen.no",
    });
  });

  it("draws nothing for an empty value or one of the wrong form", () => {
    for (const value of [null, undefined, "", []])
      expect(view({ kind: "text", label: "x" }, value)).toEqual({
        draw: "none",
      });
    expect(view({ kind: "text", label: "x" }, 4)).toEqual({ draw: "none" });
    expect(view({ kind: "number", label: "x" }, "4")).toEqual({ draw: "none" });
  });
});

const deals: ListSourceEntry = {
  kind: "list",
  path: ["sources", "crmDealsAll", "list"],
  input: "source",
  permission: "crm.read",
  outputs: {},
  selectors: { open: { label: "crm.selector.open" } },
  rowActions: {},
  refresh: ["crm"],
};

describe("list sources", () => {
  it("sends the selector only to the source's own procedure, and leaves out empty search, sort and cursor", () => {
    const binding = { source: "crm.deals.all", selector: "open" };
    expect(listInputOf(deals, binding, { q: "  ", sort: "none" }, null)).toEqual({
      selector: "open",
    });
    expect(
      listInputOf(deals, binding, { q: " fleet ", sort: { field: "value", dir: "desc" } }, "c1"),
    ).toEqual({
      selector: "open",
      q: "fleet",
      sort: { field: "value", dir: "desc" },
      cursor: "c1",
    });
    const api: ListSourceEntry = { ...deals, input: "list" };
    expect(
      listInputOf(api, { ...binding, selector: "all" }, { q: "", sort: "none" }, null),
    ).toEqual({});
    expect(() => listInputOf(api, binding, { q: "", sort: "none" }, null)).toThrow(/all/);
  });

  it("tells empty from no results by the search, and puts denial and errors first", () => {
    const at = (o: Partial<Parameters<typeof listStateOf>[0]>) =>
      listStateOf({
        allowed: true,
        pending: false,
        error: false,
        rows: 0,
        search: "",
        ...o,
      });
    expect(at({ allowed: false, pending: true })).toBe("denied");
    expect(at({ pending: true })).toBe("loading");
    expect(at({ error: true })).toBe("error");
    expect(at({})).toBe("empty");
    expect(at({ search: "zz" })).toBe("noResults");
    expect(at({ rows: 3, search: "zz" })).toBe("ready");
  });

  it("fills a detail path's params", () => {
    expect(fillPath("/crm/deals/$dealId", { dealId: "d 1" })).toBe("/crm/deals/d%201");
  });
});

describe("aggregate sources", () => {
  const answer = {
    value: 4,
    previous: null,
    series: [{ start: "s", value: 0 }],
  };
  it("is ready once the bound output has something to draw", () => {
    const at = (output: "value" | "change" | "series" | "breakdown", a = answer) =>
      aggregateStateOf(output, {
        allowed: true,
        pending: false,
        error: false,
        answer: a,
      });
    expect(at("value")).toBe("ready");
    expect(at("change")).toBe("empty");
    expect(at("series")).toBe("empty");
    expect(at("series", { ...answer, series: [{ start: "s", value: 2 }] })).toBe("ready");
    expect(at("breakdown")).toBe("empty");
    expect(
      at("breakdown", {
        ...answer,
        breakdown: [{ key: "open", value: 1 }],
      } as never),
    ).toBe("ready");
    expect(
      aggregateStateOf("value", {
        allowed: false,
        pending: true,
        error: false,
        answer,
      }),
    ).toBe("denied");
    expect(
      aggregateStateOf("value", {
        allowed: true,
        pending: true,
        error: false,
        answer: undefined,
      }),
    ).toBe("loading");
  });

  it("formats the figure as the source reads", () => {
    const base = { kind: "aggregate", path: ["x"] } as const;
    expect(
      aggregateFormat({
        ...base,
        show: "money",
        money: { currency: "EUR", minorDigits: 2 },
      })(250000),
    ).toBe("€2,500");
    expect(
      aggregateFormat({
        ...base,
        show: "money",
        money: { currency: "USD", minorDigits: 2 },
      })(3983670),
    ).toBe("$39,837");
    expect(aggregateFormat({ ...base, show: "percent" })(12.5)).toBe("12.5%");
    expect(aggregateFormat({ ...base, show: "duration" })(90)).toBe("90 min");
    expect(aggregateFormat({ ...base, show: "number" })(1200)).toBe("1,200");
  });
});

const list = (heading: string): ListSection => ({
  type: "list",
  heading,
  source: { source: "crm.deals.all", selector: "all" },
  row: {
    title: "title",
    leading: "none",
    meta: ["none", "none"],
    trailing: "none",
  },
  search: false,
  limit: 5,
  onPress: { kind: "none" },
  empty: { title: "t", body: "b", action: "none" },
});

describe("placeRegions", () => {
  it("orders regions as the template does and numbers sections top to bottom across them", () => {
    const screen: Pick<ScreenSpec, "template" | "regions"> = {
      template: "overview",
      regions: [
        { region: "side", holds: "sections", sections: [list("s0")] },
        {
          region: "main",
          holds: "sections",
          sections: [list("m0"), list("m1")],
        },
        { region: "summary", holds: "block", block: [] },
      ],
    };
    expect(placeRegions(screen).map((p) => [p.id, p.first])).toEqual([
      ["summary", 0],
      ["main", 0],
      ["side", 2],
    ]);
    expect(sectionsOf(screen).map((s) => [s.index, (s.section as ListSection).heading])).toEqual([
      [0, "m0"],
      [1, "m1"],
      [2, "s0"],
    ]);
  });

  it("leaves out a region its template does not hold", () => {
    expect(
      placeRegions({
        template: "feed",
        regions: [{ region: "side", holds: "sections", sections: [list("x")] }],
      }),
    ).toEqual([]);
  });
});

describe("presence", () => {
  it("hides a section from a person who cannot read it, and an empty one without a designed state or on home", () => {
    const empty = { title: "t", body: "b", action: "none" } as const;
    expect(presenceOf("denied", empty, false)).toBe("hidden");
    expect(presenceOf("loading", "hide", false)).toBe("pending");
    expect(presenceOf("empty", empty, false)).toBe("shown");
    expect(presenceOf("empty", "hide", false)).toBe("hidden");
    expect(presenceOf("empty", empty, true)).toBe("hidden");
    expect(presenceOf("noResults", "hide", true)).toBe("shown");
    expect(presenceOf("error", "hide", true)).toBe("shown");
  });

  it("folds a slot's frames: shown when any shows, pending while any loads, hidden only when all are", () => {
    expect(slotPresence(undefined)).toBe("shown");
    expect(
      slotPresence(
        new Map([
          ["a", "hidden"],
          ["b", "pending"],
        ]),
      ),
    ).toBe("pending");
    expect(
      slotPresence(
        new Map([
          ["a", "hidden"],
          ["b", "shown"],
        ]),
      ),
    ).toBe("shown");
    expect(
      slotPresence(
        new Map([
          ["a", "hidden"],
          ["b", "hidden"],
        ]),
      ),
    ).toBe("hidden");
  });
});

describe("pressOf", () => {
  const actions: Record<string, ActionEntry> = {
    "crm.newDeal": {
      id: "crm.newDeal",
      label: "shell.nav.settings",
      icon: "plus",
      kind: "dialog",
      dialog: "d",
    },
  };
  const registry = {
    screens: {
      pipeline: {
        title: "shell.nav.dashboard",
        icon: "chart",
        permissions: ["crm.read"],
      },
    },
    links: {
      help: { label: "shell.nav.inbox", url: "https://help.example.com" },
    },
  } as unknown as ScreenRegistry;
  const host = (permissions: string[], allowed: boolean) => ({
    registry,
    permissions,
    actions: {
      entry: (id: string) => actions[id],
      allowed: () => allowed,
      run: () => undefined,
    },
  });

  it("hides an action the person may not run, and a screen whose sources they may read none of", () => {
    expect(pressOf({ kind: "action", action: "crm.newDeal" }, host([], false))).toBeNull();
    expect(pressOf({ kind: "action", action: "crm.gone" }, host([], true))).toBeNull();
    expect(pressOf({ kind: "screen", screen: "pipeline" }, host([], true))).toBeNull();
    expect(pressOf({ kind: "screen", screen: "pipeline" }, host(["crm.read"], true))).toMatchObject(
      {
        href: "/screens/pipeline",
        icon: "chart",
      },
    );
  });

  it("opens a declared link in a new tab and runs an action through the frame", () => {
    expect(pressOf({ kind: "link", link: "help" }, host([], true))).toMatchObject({
      href: "https://help.example.com",
      external: true,
    });
    expect(pressOf({ kind: "link", link: "other" }, host([], true))).toBeNull();
    expect(pressOf({ kind: "action", action: "crm.newDeal" }, host([], true))?.onPress).toBeTypeOf(
      "function",
    );
  });
});

describe("composed blocks", () => {
  const node = (id: string, parent: string, slot = "children"): BlockNode => ({
    id,
    parent,
    slot,
    type: "stack",
    props: {},
    bind: { kind: "none" },
  });

  it("groups nodes by parent and slot in the block's order, and drops a node whose parent is missing", () => {
    const tree = blockTree([
      node("a", "root"),
      node("b", "a"),
      node("c", "a", "footer"),
      node("d", "x"),
      node("e", "d"),
    ]);
    expect(
      tree
        .get("root")
        ?.get("children")
        ?.map((n) => n.id),
    ).toEqual(["a"]);
    expect(
      tree
        .get("a")
        ?.get("children")
        ?.map((n) => n.id),
    ).toEqual(["b"]);
    expect(
      tree
        .get("a")
        ?.get("footer")
        ?.map((n) => n.id),
    ).toEqual(["c"]);
    expect(tree.has("x")).toBe(false);
  });

  it("passes only the descriptor's props set to one of their options", () => {
    const descriptor = {
      id: "stack",
      props: { gap: { options: [{ id: "sm" }, { id: "md" }] } },
      accepts: { children: ["text"] },
    };
    expect(descriptorProps({ props: { gap: "md", direction: "row" } }, descriptor)).toEqual({
      gap: "md",
    });
    expect(descriptorProps({ props: { gap: "huge" } }, descriptor)).toEqual({});
    expect(descriptorProps({ props: { gap: "md" } }, undefined)).toEqual({});
  });
});
