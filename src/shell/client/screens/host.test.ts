// @vitest-environment jsdom
import { toastQueue } from "@app/ds";
import { act, createElement, lazy, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { t } from "../i18n";
import { BlockRenderer } from "./BlockRenderer";
import { useListSource, useRowAction, type ListState } from "./data";
import { OutputValue } from "./OutputValue";
import type { ScreenRegistry, SectionProps } from "./registry";
import { SectionFrame } from "./SectionFrame";
import { ScreenView } from "./ScreenHost";
import { SlotProvider, type ScreenLayout } from "./context";
import { useSectionSearch } from "./search";
import type { BlockNode, ListSection, ScreenSpec } from "./spec";
import { screenTestHost, ScreenTestFrame, testQueryClient, type FixtureAnswer } from "./testing";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LIST = "sources.dealsAll.list";
const registry: Pick<ScreenRegistry, "sources" | "routes"> = {
  sources: {
    "crm.deals.all": {
      kind: "list",
      path: ["sources", "dealsAll", "list"],
      input: "source",
      permission: "crm.read",
      outputs: {
        title: { kind: "text", label: "shell.nav.dashboard" },
        status: {
          kind: "status",
          label: "shell.nav.inbox",
          values: {
            open: { label: "shell.screen.yes", tone: "neutral" },
            lost: { label: "shell.screen.no", tone: "danger" },
          },
        },
      },
      selectors: { open: { label: "shell.nav.more" } },
      rowActions: {
        "crm.deals.win": {
          path: ["crm", "deals", "win"],
          permission: "crm.write",
          label: "shell.nav.settings",
          icon: "check",
          undo: ["crm", "deals", "reopen"],
        },
      },
      refresh: ["crm"],
    },
  },
  routes: {
    "crm.deal": {
      to: "/crm/deals/$dealId",
      param: "dealId",
      permission: "crm.read",
    },
  },
};

const rows = (n: number, from = 0) =>
  Array.from({ length: n }, (_, i) => ({
    id: `d${from + i}`,
    title: `Deal ${from + i}`,
    status: "open",
  }));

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
  toastQueue.clear();
});

/** A remembered layout over a map, as local storage holds it for one screen. */
const remembering = (
  saved: Record<string, string>,
  seeded = false,
): ScreenLayout & { saved: Record<string, string> } => ({
  saved,
  seeded,
  read: (key) => saved[key],
  write: (key, value) => void (saved[key] = value),
});

const settle = async () => {
  for (let i = 0; i < 5; i += 1) await act(async () => new Promise((r) => setTimeout(r, 0)));
};

function mount(
  element: ReactNode,
  o: {
    answers?: Record<string, FixtureAnswer>;
    permissions?: string[];
    home?: boolean;
    search?: Record<string, unknown>;
    layout?: ScreenLayout;
  } = {},
) {
  const test = screenTestHost({ registry, ...o });
  act(() =>
    root.render(
      createElement(
        ScreenTestFrame,
        { host: test.host, log: test.log, client: testQueryClient() },
        element,
      ),
    ),
  );
  return test;
}

describe("SectionFrame", () => {
  const frame = (
    state: Parameters<typeof SectionFrame>[0]["state"],
    empty: "hide" | ListSection["empty"],
  ) =>
    createElement(SectionFrame, {
      heading: "shell.nav.dashboard",
      state,
      empty,
      skeleton: "rows",
      retry: () => undefined,
      children: createElement("p", { "data-testid": "body" }, "rows"),
    });
  const designed = {
    title: "shell.dashboard.emptyTitle",
    body: "shell.dashboard.emptyBody",
    action: "none",
  } as const;

  it("draws its heading with its content, and the content only once ready", () => {
    const { log } = mount(frame("ready", "hide"));
    expect(host.querySelector("h2")?.textContent).toBe("Dashboard");
    expect(host.querySelector("[data-testid=body]")).not.toBeNull();
    expect([...log.presence.values()]).toEqual(["shown"]);
  });

  it("marks itself busy while loading, with its heading and no content or empty state", () => {
    const { log } = mount(frame("loading", designed));
    expect(host.querySelector("[aria-busy=true]")).not.toBeNull();
    expect(host.querySelector("[data-testid=body]")).toBeNull();
    expect(host.textContent).not.toContain("Your latest work");
    expect([...log.presence.values()]).toEqual(["pending"]);
  });

  it("loads in the layout it fills: covers or none, a carousel's controls when paged, a split view's two panes", () => {
    const loading = (skeleton: Parameters<typeof SectionFrame>[0]["skeleton"]) => {
      mount(
        createElement(SectionFrame, {
          heading: "none",
          state: "loading",
          empty: "hide",
          skeleton,
          retry: () => undefined,
          children: null,
        }),
      );
      return {
        cards: host.querySelectorAll("article[aria-busy=true]").length,
        covers: host.querySelectorAll(".screen-skeleton-cover").length,
        controls: host.querySelectorAll('[data-shape="circle"]').length,
        split: host.querySelectorAll(".screen-skeleton-split > .screen-skeleton-split-pane").length,
      };
    };
    expect(loading("cards")).toEqual({
      cards: 3,
      covers: 0,
      controls: 0,
      split: 0,
    });
    expect(loading("covers")).toEqual({
      cards: 3,
      covers: 3,
      controls: 0,
      split: 0,
    });
    expect(loading("pagedCards")).toEqual({
      cards: 3,
      covers: 0,
      controls: 2,
      split: 0,
    });
    expect(loading("pagedCovers")).toEqual({
      cards: 3,
      covers: 3,
      controls: 2,
      split: 0,
    });
    expect(loading("split")).toMatchObject({ cards: 0, split: 1 });
    // A hero's panel holds its place, with the action's, while the hero's code loads.
    loading("hero");
    expect(host.querySelector(".ds-surface .screen-skeleton-action")).not.toBeNull();
  });

  it("draws the designed empty state, or nothing when it hides, and nothing at all for a person denied", () => {
    mount(frame("empty", designed));
    expect(host.textContent).toContain(t("shell.dashboard.emptyTitle"));
    const hidden = mount(frame("empty", "hide"));
    expect(host.innerHTML).toBe("");
    expect([...hidden.log.presence.values()]).toEqual(["hidden"]);
    mount(frame("denied", designed));
    expect(host.innerHTML).toBe("");
  });

  it("remembers what it settled to, and holds a designed empty state unseen in its place while it loads", () => {
    const layout = remembering({});
    const inSlot = (element: ReactNode) =>
      createElement(SlotProvider, {
        value: { index: 0, report: () => undefined },
        children: element,
      });
    mount(inSlot(frame("empty", designed)), { layout });
    expect(layout.saved).toEqual({ "s0.rows": "empty" });
    mount(inSlot(frame("loading", designed)), { layout });
    const held = host.querySelector(".screen-held");
    expect(held?.getAttribute("aria-hidden")).toBe("true");
    expect(held?.textContent).toContain(t("shell.dashboard.emptyTitle"));
    expect(host.querySelector(".ds-skeleton")).toBeNull();
    expect(host.querySelector("[aria-busy=true]")).not.toBeNull();
    layout.saved["s0.rows"] = "shown";
    mount(inSlot(frame("loading", designed)), { layout });
    expect(host.querySelector(".screen-held")).toBeNull();
  });

  it("draws nothing while it loads where it hid when empty last time, and a new production screen expects empty", () => {
    const inSlot = (element: ReactNode) =>
      createElement(SlotProvider, {
        value: { index: 0, report: () => undefined },
        children: element,
      });
    mount(inSlot(frame("loading", "hide")), { layout: remembering({ "s0.rows": "hidden" }, true) });
    expect(host.querySelector("section")).toBeNull();
    mount(inSlot(frame("loading", "hide")), { layout: remembering({}) });
    expect(host.querySelector("section")).toBeNull();
    mount(inSlot(frame("loading", "hide")), { layout: remembering({}, true) });
    expect(host.querySelector("section")).not.toBeNull();
  });

  it("takes an own section's first visit as it declares, and holds a designed empty state before its own places", () => {
    const own = (firstVisit?: {
      seeded: "shown" | "empty" | "hidden";
      empty: "shown" | "empty" | "hidden";
    }) =>
      createElement(SlotProvider, {
        value: { index: 0, report: () => undefined },
        children: createElement(SectionFrame, {
          heading: "none",
          state: "loading",
          empty: "hide",
          skeleton: "own",
          ...(firstVisit ? { firstVisit } : {}),
          retry: () => undefined,
          children: createElement("p", { "data-testid": "places" }, "places"),
        }),
      });
    const places = () => host.querySelector("[data-testid=places]");
    // By default a new workspace's empty answer hides a section that hides when empty; the demo shows it.
    mount(own(), { layout: remembering({}) });
    expect(places()).toBeNull();
    mount(own(), { layout: remembering({}, true) });
    expect(places()).not.toBeNull();
    // A stat row's zeros show in a new workspace; a getting-started state hides over the demo's rows.
    mount(own({ seeded: "shown", empty: "shown" }), { layout: remembering({}) });
    expect(places()).not.toBeNull();
    mount(own({ seeded: "hidden", empty: "shown" }), { layout: remembering({}, true) });
    expect(places()).toBeNull();
    // What it settled to last time wins over the first visit.
    mount(own({ seeded: "hidden", empty: "shown" }), {
      layout: remembering({ "s0.own": "shown" }, true),
    });
    expect(places()).not.toBeNull();
    mount(
      createElement(SlotProvider, {
        value: { index: 0, report: () => undefined },
        children: createElement(SectionFrame, {
          heading: "shell.nav.dashboard",
          state: "loading",
          empty: designed,
          skeleton: "own",
          retry: () => undefined,
          children: createElement("p", { "data-testid": "places" }, "places"),
        }),
      }),
      { layout: remembering({ "s0.own": "empty" }) },
    );
    expect(places()).toBeNull();
    expect(host.querySelector(".screen-held")?.textContent).toContain(
      t("shell.dashboard.emptyTitle"),
    );
  });

  it("shows a section only with data on the home page", () => {
    mount(frame("empty", designed), { home: true });
    expect(host.innerHTML).toBe("");
  });

  it("keeps the section's controls above the no-results state, and offers Retry after an error", () => {
    mount(frame("noResults", "hide"));
    expect(host.querySelector("[data-testid=body]")).not.toBeNull();
    expect(host.textContent).toContain("No matches");
    let retried = 0;
    act(() =>
      root.render(
        createElement(
          ScreenTestFrame,
          {
            host: screenTestHost({ registry }).host,
            client: testQueryClient(),
          },
          createElement(SectionFrame, {
            heading: "none",
            state: "error",
            empty: "hide",
            skeleton: "table",
            retry: () => void (retried += 1),
            children: null,
          }),
        ),
      ),
    );
    expect(host.querySelector("h2")).toBeNull();
    const retry = [...host.querySelectorAll("button")].find((b) => b.textContent === "Try again");
    act(() => retry!.click());
    expect(retried).toBe(1);
  });
});

describe("useListSource", () => {
  let seen: ListState | undefined;
  function Probe({ q = "", limit }: { q?: string; limit: number }) {
    seen = useListSource({ source: "crm.deals.all", selector: "open" }, { q, sort: "none", limit });
    return null;
  }

  it("pages through the source until it holds the limit, and says more remain", async () => {
    const { log } = mount(createElement(Probe, { limit: 5 }), {
      answers: {
        [LIST]: (input: unknown) =>
          (input as { cursor?: string }).cursor
            ? { rows: rows(3, 3), next: "c2" }
            : { rows: rows(3), next: "c1" },
      },
    });
    await settle();
    expect(seen?.state).toBe("ready");
    expect(seen?.rows.map((r) => r.id)).toEqual(["d0", "d1", "d2", "d3", "d4"]);
    expect(seen?.more).toBe(true);
    expect(log.calls.map((c) => c.input)).toEqual([
      { selector: "open" },
      { selector: "open", cursor: "c1" },
    ]);
  });

  it("tells no results from empty, never calls for a person who cannot read, and fails to the error state", async () => {
    mount(createElement(Probe, { q: "zz", limit: 5 }), {
      answers: { [LIST]: { rows: [], next: null } },
    });
    await settle();
    expect(seen?.state).toBe("noResults");
    const denied = mount(createElement(Probe, { limit: 5 }), {
      permissions: [],
    });
    await settle();
    expect(seen?.state).toBe("denied");
    expect(denied.log.calls).toEqual([]);
    mount(createElement(Probe, { limit: 5 }), {
      answers: { [LIST]: { reject: { status: 500 } } },
    });
    await settle();
    expect(seen?.state).toBe("error");
  });
});

describe("useRowAction", () => {
  let action: ReturnType<typeof useRowAction> | undefined;
  function Probe({ press }: { press: Parameters<typeof useRowAction>[1] }) {
    action = useRowAction("crm.deals.all", press);
    return null;
  }

  it("opens the row's detail route with its id", async () => {
    const { log } = mount(createElement(Probe, { press: { kind: "open", route: "crm.deal" } }));
    await act(() => action!.run("d7"));
    expect(log.navigations).toEqual([{ to: "/crm/deals/$dealId", params: { dealId: "d7" } }]);
  });

  it("runs a declared row action and offers its undo in the toast", async () => {
    const { log } = mount(createElement(Probe, { press: { kind: "run", api: "crm.deals.win" } }), {
      permissions: ["crm.read", "crm.write"],
      answers: {
        "crm.deals.win": { ok: true },
        "crm.deals.reopen": { ok: true },
      },
    });
    expect(action?.allowed).toBe(true);
    await act(() => action!.run("d3"));
    const toast = toastQueue.visibleToasts[0]?.content;
    expect(toast?.title).toBe("Done");
    expect(toast?.action?.label).toBe("Undo");
    await act(async () => toast!.action!.onAction());
    expect(log.calls.map((c) => [c.path, c.input])).toEqual([
      ["crm.deals.win", { id: "d3" }],
      ["crm.deals.reopen", { id: "d3" }],
    ]);
  });

  it("is not allowed without the API's permission, and runs nothing then", async () => {
    const { log } = mount(createElement(Probe, { press: { kind: "run", api: "crm.deals.win" } }));
    expect(action?.allowed).toBe(false);
    await act(() => action!.run("d3"));
    expect(log.calls).toEqual([]);
  });
});

describe("useSectionSearch", () => {
  it("reads and writes the section's own key", () => {
    let pair: [string, (v: string) => void] | undefined;
    function Probe() {
      pair = useSectionSearch<string>(3, "sort");
      return null;
    }
    const { log } = mount(createElement(Probe), {
      search: { "s3.sort": "value", "s2.sort": "other" },
    });
    expect(pair?.[0]).toBe("value");
    act(() => pair![1]("title"));
    expect(log.search.get("s3.sort")).toBe("title");
    expect(log.search.get("s2.sort")).toBe("other");
  });
});

describe("OutputValue", () => {
  it("draws a pill only for a value off neutral, and marks each value's kind and place", () => {
    mount(
      createElement(
        "div",
        null,
        createElement(OutputValue, {
          source: "crm.deals.all",
          field: "status",
          value: "open",
          place: "meta",
        }),
        createElement(OutputValue, {
          source: "crm.deals.all",
          field: "status",
          value: "lost",
          place: "meta",
        }),
        createElement(OutputValue, {
          source: "crm.deals.all",
          field: "title",
          value: "",
          place: "title",
        }),
      ),
    );
    const [quiet, loud] = [...host.querySelectorAll("[data-value=status]")];
    expect(quiet?.getAttribute("data-tone")).toBe("neutral");
    expect(quiet?.querySelector(".ds-badge")).toBeNull();
    expect(quiet?.textContent).toBe("Yes");
    expect(loud?.querySelector(".ds-badge")?.textContent).toBe("No");
    expect(loud?.getAttribute("data-place")).toBe("meta");
    expect(host.querySelector("[data-value=text]")).toBeNull();
  });
});

const listSection = (heading: string): ListSection => ({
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
  empty: {
    title: "shell.dashboard.emptyTitle",
    body: "shell.dashboard.emptyBody",
    action: "none",
  },
});

describe("ScreenView", () => {
  const screen: ScreenSpec = {
    id: "pipeline",
    template: "overview",
    title: "shell.nav.dashboard",
    description: "none",
    icon: "chart",
    placement: "views",
    header: { primary: "crm.newDeal", secondary: "crm.import" },
    regions: [
      {
        region: "main",
        holds: "sections",
        sections: [listSection("shell.nav.inbox"), listSection("shell.nav.audit")],
      },
    ],
  };
  /** A list section of the fixture: its frame hides when the source is empty. */
  function FixtureList({ spec }: SectionProps<ListSection>) {
    const list = useListSource(spec.source, {
      q: "",
      sort: "none",
      limit: spec.limit,
    });
    return createElement(SectionFrame, {
      heading: spec.heading,
      state: list.state,
      empty: "hide",
      skeleton: "rows",
      retry: list.retry,
      children: createElement(
        "ul",
        null,
        ...list.rows.map((r) => createElement("li", { key: r.id }, String(r.title))),
      ),
    });
  }
  const view = (o: {
    home?: boolean;
    answer: FixtureAnswer;
    permissions?: string[];
    layout?: ScreenLayout;
  }) => {
    const { host: value } = screenTestHost({
      registry: { ...registry, sections: { list: FixtureList as never } },
      answers: { [LIST]: o.answer },
      actions: {
        "crm.newDeal": {
          id: "crm.newDeal",
          label: "shell.nav.settings",
          icon: "plus",
          kind: "dialog",
          dialog: "d",
        },
        "crm.import": {
          id: "crm.import",
          label: "shell.nav.more",
          icon: "upload",
          kind: "navigate",
          to: "/crm/import",
          permission: "crm.write",
        },
      },
      ...(o.permissions ? { permissions: o.permissions } : {}),
      home: o.home ?? false,
      screen: "pipeline",
      ...(o.layout ? { layout: o.layout } : {}),
    });
    act(() =>
      root.render(
        createElement(
          ScreenTestFrame,
          { host: value, client: testQueryClient() },
          createElement(ScreenView, { screen, host: value }),
        ),
      ),
    );
  };

  it("draws one h1, the header actions the person may run, and each section in its own data-block", async () => {
    view({ answer: { rows: rows(2), next: null } });
    await settle();
    expect([...host.querySelectorAll("h1")].map((h) => h.textContent)).toEqual(["Dashboard"]);
    expect([...host.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Settings"]);
    expect(
      [...host.querySelectorAll("[data-block]")].map((b) => b.getAttribute("data-block")),
    ).toEqual(["section:list", "section:list"]);
    expect(host.querySelectorAll("[data-region=main] li")).toHaveLength(4);
  });

  it("greets the person on the home page and shows the first-run state when no section has data", async () => {
    view({ home: true, answer: { rows: [], next: null } });
    await settle();
    expect(host.querySelector("h1")?.textContent).toMatch(
      /^Good (morning|afternoon|evening), Ada$/,
    );
    expect(host.textContent).toContain(t("shell.dashboard.emptyTitle"));
    expect(host.querySelector(".screen-body")?.hasAttribute("hidden")).toBe(true);
  });

  it("keeps the screen busy while a section that draws nothing as it loads waits for its answer", async () => {
    view({
      answer: () => new Promise(() => undefined),
      layout: remembering({ "s0.rows": "hidden", "s1.rows": "hidden" }, true),
    });
    await settle();
    expect(host.querySelectorAll("section")).toHaveLength(0);
    expect(host.querySelector(".screen-body")?.getAttribute("aria-busy")).toBe("true");
  });

  it("mounts every section at once in its own loading layout once their code has loaded, drawing nothing before", async () => {
    let load: (component: { default: typeof FixtureList }) => void = () => undefined;
    const Lazy = lazy(
      () => new Promise<{ default: typeof FixtureList }>((resolve) => (load = resolve)),
    );
    const two: ScreenSpec = {
      ...screen,
      regions: [
        {
          region: "summary",
          holds: "sections",
          sections: [{ ...listSection("shell.nav.inbox"), type: "timeline" } as never],
        },
        { region: "main", holds: "sections", sections: [listSection("shell.nav.audit")] },
      ],
    };
    const { host: value } = screenTestHost({
      registry: { ...registry, sections: { list: FixtureList as never, timeline: Lazy as never } },
      answers: { [LIST]: () => new Promise(() => undefined) },
      screen: "pipeline",
    });
    act(() =>
      root.render(
        createElement(
          ScreenTestFrame,
          { host: value, client: testQueryClient() },
          createElement(ScreenView, { screen: two, host: value }),
        ),
      ),
    );
    await settle();
    // One section's code still loads: neither draws, and the body holds the page's height, marked busy.
    expect(host.querySelectorAll("section")).toHaveLength(0);
    expect(host.querySelector(".screen-body .screen-code-pending")?.getAttribute("aria-busy")).toBe(
      "true",
    );
    await act(async () => load({ default: FixtureList }));
    await settle();
    expect(host.querySelector(".screen-code-pending")).toBeNull();
    expect([...host.querySelectorAll("section")].map((s) => s.getAttribute("data-state"))).toEqual([
      "loading",
      "loading",
    ]);
  });

  it("leaves a section out for a person who cannot read its source", async () => {
    view({ answer: { rows: rows(2), next: null }, permissions: [] });
    await settle();
    expect(host.querySelectorAll("li")).toHaveLength(0);
    expect(host.querySelectorAll(".screen-slot:empty")).toHaveLength(2);
  });
});

describe("BlockRenderer", () => {
  const nodes: BlockNode[] = [
    {
      id: "card",
      parent: "root",
      slot: "children",
      type: "card",
      props: { appearance: "outlined" },
      bind: { kind: "none" },
    },
    {
      id: "stack",
      parent: "card",
      slot: "children",
      type: "stack",
      props: { gap: "sm", bogus: "x" },
      bind: { kind: "none" },
    },
    {
      id: "text",
      parent: "stack",
      slot: "children",
      type: "text",
      props: {},
      bind: { kind: "copy", copy: "shell.nav.inbox" },
    },
    {
      id: "go",
      parent: "card",
      slot: "footer",
      type: "button",
      props: { emphasis: "outlined" },
      bind: {
        kind: "action",
        label: "shell.nav.audit",
        action: { kind: "link", link: "help" },
      },
    },
    {
      id: "hidden",
      parent: "card",
      slot: "footer",
      type: "button",
      props: {},
      bind: {
        kind: "action",
        label: "shell.nav.more",
        action: { kind: "action", action: "crm.gone" },
      },
    },
  ];
  it("nests each node in its parent's slot, passes descriptor props, and leaves out a hidden press", () => {
    const { host: value } = screenTestHost({
      registry: {
        ...registry,
        links: {
          help: { label: "shell.nav.inbox", url: "https://help.example.com" },
        },
        blocks: {
          card: {
            id: "card",
            props: { appearance: { options: [{ id: "outlined" }] } },
            accepts: { children: ["stack"], footer: ["button"] },
          },
          stack: {
            id: "stack",
            props: { gap: { options: [{ id: "sm" }] } },
            accepts: { children: ["text"] },
          },
          text: { id: "text", props: {}, accepts: {} },
          button: {
            id: "button",
            props: { emphasis: { options: [{ id: "outlined" }] } },
            accepts: {},
          },
        },
      },
    });
    act(() =>
      root.render(
        createElement(
          ScreenTestFrame,
          { host: value, client: testQueryClient() },
          createElement(BlockRenderer, { nodes }),
        ),
      ),
    );
    const card = host.querySelector(".ds-card");
    expect(card?.textContent).toContain("Inbox");
    const links = [...host.querySelectorAll("a")];
    expect(
      links.map((a) => [a.textContent, a.getAttribute("rel"), a.getAttribute("target")]),
    ).toEqual([["Audit log", "noopener noreferrer", "_blank"]]);
    expect(host.textContent).not.toContain("More");
    expect(host.querySelector("[bogus]")).toBeNull();
  });

  it("holds a bound stat's label and figure in place while its source loads", async () => {
    const figure: BlockNode = {
      id: "figure",
      parent: "root",
      slot: "children",
      type: "stat",
      props: {},
      bind: {
        kind: "output",
        source: "crm.deals.openValue",
        output: "value",
        label: "shell.nav.inbox",
      },
    };
    const { host: value } = screenTestHost({
      registry: {
        ...registry,
        sources: {
          ...registry.sources,
          "crm.deals.openValue": {
            kind: "aggregate",
            path: ["sources", "dealsOpenValue", "aggregate"],
            show: "number",
          },
        },
        blocks: { stat: { id: "stat", props: {}, accepts: {} } },
      },
      answers: { "sources.dealsOpenValue.aggregate": () => new Promise(() => undefined) },
    });
    act(() =>
      root.render(
        createElement(
          ScreenTestFrame,
          { host: value, client: testQueryClient() },
          createElement(BlockRenderer, { nodes: [figure] }),
        ),
      ),
    );
    await settle();
    expect(host.textContent).toContain("Inbox");
    expect(host.querySelector(".ds-skeleton")).not.toBeNull();
  });
});
