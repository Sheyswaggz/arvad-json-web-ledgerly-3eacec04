// Generated: each slot contribution's place in the shell's registries and the targets it names; regenerate instead of editing.
import { isProcedure } from "@orpc/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PREFERENCES } from "../../src/generated/config";
import {
  ACTIONS,
  DASHBOARD,
  DIALOGS,
  EMPTY_STATES,
  HEADER_ACTIONS,
  NAV,
  NOTIFICATION_KINDS,
  PALETTE,
  SEARCH,
  SETTINGS,
  SHORTCUTS,
  TOP_BAR,
} from "../../src/generated/registry";
import { appRouter } from "../../src/generated/router";
import { NOTIFY_BY_API, RAISED_BY_JOB } from "../../src/generated/server-registry";

const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");
// The paths the route tree serves, as links name them.
const tree = read("src/routeTree.gen.ts");
const ROUTES = new Set(
  [...(/interface FileRoutesByTo \{([^}]*)\}/.exec(tree)?.[1] ?? "").matchAll(/"([^"]+)":/g)].map(
    (m) => m[1],
  ),
);
const COPY = JSON.parse(read("src/translations/en.json")) as Record<string, string>;

const procedureAt = (path: readonly string[]) =>
  path.reduce<unknown>(
    (node, key) => (node as Record<string, unknown> | undefined)?.[key],
    appRouter,
  );
const expectProcedure = (path: readonly string[], who: string) =>
  expect(isProcedure(procedureAt(path)), `${who}: no procedure ${path.join(".")}`).toBe(true);
const expectRoute = (path: string, who: string) =>
  expect(ROUTES.has(path), `${who}: no route ${path}`).toBe(true);
const expectCopy = (key: string, who: string) =>
  expect(COPY[key], `${who}: no copy ${key}`).toBeTypeOf("string");
/** The action exists, with its label, and what it opens exists: a route, a procedure or a dialog. */
const expectAction = (id: string, who: string) => {
  const action = ACTIONS[id];
  expect(action, `${who}: no action ${id}`).toBeDefined();
  if (!action) return;
  expectCopy(action.label, id);
  if (action.kind === "navigate") expectRoute(action.to, id);
  else if (action.kind === "api") expectProcedure(action.api, id);
  else expect(DIALOGS[action.dialog], `${id}: no dialog ${action.dialog}`).toBeDefined();
};

const SIDEBAR: readonly {
  section: string;
  item: {
    id: string;
    label: string;
    icon: string;
    to: string;
    count?: readonly string[];
    permission?: string;
    anyOf?: readonly string[];
    secondary?: true;
  };
}[] = [
  {
    section: "invoices.billing",
    item: {
      id: "invoices.list",
      label: "invoices.nav.invoices",
      icon: "file-text",
      to: "/invoices",
      count: ["invoices", "sources", "invoices", "overdue"],
    },
  },
  {
    section: "invoices.billing",
    item: {
      id: "invoices.estimates",
      label: "invoices.nav.estimates",
      icon: "file",
      to: "/invoices/estimates",
      count: ["invoices", "sources", "estimates", "awaiting"],
    },
  },
  {
    section: "invoices.billing",
    item: {
      id: "invoices.clients",
      label: "invoices.nav.clients",
      icon: "users",
      to: "/invoices/clients",
    },
  },
  {
    section: "invoices.billing",
    item: {
      id: "invoices.payments",
      label: "invoices.nav.payments",
      icon: "wallet",
      to: "/invoices/payments",
    },
  },
  {
    section: "invoices.billing",
    item: {
      id: "invoices.aging",
      label: "invoices.nav.aging",
      icon: "chart-bar",
      to: "/invoices/aging",
      secondary: true,
    },
  },
  {
    section: "invoices.billing",
    item: {
      id: "invoices.journal",
      label: "invoices.nav.journal",
      icon: "book",
      to: "/invoices/journal",
      secondary: true,
    },
  },
  {
    section: "invoices.billing",
    item: {
      id: "invoices.items",
      label: "invoices.nav.items",
      icon: "tag",
      to: "/invoices/items",
      secondary: true,
    },
  },
  {
    section: "invoices.billing",
    item: {
      id: "invoices.taxes",
      label: "invoices.nav.taxes",
      icon: "percent",
      to: "/invoices/taxes",
      secondary: true,
    },
  },
  {
    section: "reports.insights",
    item: {
      id: "reports.reports",
      label: "reports.nav",
      icon: "trending-up",
      to: "/reports",
      permission: "reports.read",
    },
  },
  {
    section: "reports.insights",
    item: {
      id: "reports.schedules",
      label: "reports.schedules.nav",
      icon: "calendar",
      to: "/reports/schedules",
      count: ["reports", "sources", "schedules", "active"],
      permission: "reports.read",
      secondary: true,
    },
  },
];
const HEADER_PLACES: readonly { page: string | null; offered: readonly string[] }[] = [
  { page: null, offered: ["invoices.new"] },
  { page: "/invoices", offered: [] },
  { page: "/invoices/$invoiceId", offered: [] },
  { page: "/invoices/estimates", offered: [] },
  { page: "/invoices/estimates/$estimateId", offered: [] },
  { page: "/invoices/clients", offered: [] },
  { page: "/invoices/clients/$clientId", offered: [] },
  { page: "/invoices/payments", offered: [] },
  { page: "/invoices/aging", offered: [] },
  { page: "/invoices/journal", offered: [] },
  { page: "/invoices/items", offered: [] },
  { page: "/invoices/taxes", offered: [] },
  { page: "/reports", offered: [] },
  { page: "/reports/new", offered: [] },
  { page: "/reports/$reportId", offered: [] },
  { page: "/reports/$reportId/edit", offered: [] },
  { page: "/reports/schedules", offered: [] },
];
const PALETTE_ACTIONS: readonly { section: string; action: { id: string; shortcut?: string } }[] = [
  { section: "invoices.section", action: { id: "invoices.new", shortcut: "c" } },
  { section: "invoices.section", action: { id: "invoices.newEstimate" } },
  { section: "invoices.section", action: { id: "invoices.newClient" } },
  { section: "invoices.section", action: { id: "invoices.recordPayment" } },
  { section: "invoices.section", action: { id: "invoices.open", shortcut: "g v" } },
  { section: "invoices.section", action: { id: "invoices.openAging" } },
  { section: "reports.section", action: { id: "reports.new" } },
  { section: "reports.section", action: { id: "reports.open" } },
  { section: "reports.section", action: { id: "reports.openSchedules" } },
];
const SEARCH_PROVIDERS: readonly {
  id: string;
  label: string;
  list: readonly string[];
  title: string;
  subtitle?: string;
  to: string;
}[] = [
  {
    id: "invoices.invoices",
    label: "invoices.search.invoices",
    list: ["invoices", "invoices", "list"],
    title: "title",
    subtitle: "status",
    to: "/invoices/$invoiceId",
  },
  {
    id: "invoices.estimates",
    label: "invoices.search.estimates",
    list: ["invoices", "estimates", "list"],
    title: "title",
    subtitle: "status",
    to: "/invoices/estimates/$estimateId",
  },
  {
    id: "invoices.clients",
    label: "invoices.search.clients",
    list: ["accounting", "customers", "list"],
    title: "name",
    subtitle: "email",
    to: "/invoices/clients/$clientId",
  },
  {
    id: "reports.reports",
    label: "reports.search.heading",
    list: ["reports", "reports", "list"],
    title: "name",
    subtitle: "chart",
    to: "/reports/$reportId",
  },
];
const WIDGETS: readonly {
  id: string;
  kind: string;
  label: string;
  size: string;
  source: readonly string[];
  action: string;
  permission?: string;
}[] = [
  {
    id: "invoices.overdue",
    kind: "stat",
    label: "invoices.widget.overdue",
    size: "S",
    source: ["invoices", "sources", "invoices", "overdue"],
    action: "invoices.open",
  },
  {
    id: "invoices.awaiting",
    kind: "stat",
    label: "invoices.widget.awaiting",
    size: "S",
    source: ["invoices", "sources", "invoices", "awaiting"],
    action: "invoices.open",
  },
  {
    id: "invoices.issued",
    kind: "chart",
    label: "invoices.widget.issued",
    size: "L",
    source: ["invoices", "sources", "invoices", "count"],
    action: "invoices.open",
  },
  {
    id: "invoices.recent",
    kind: "list",
    label: "invoices.widget.recent",
    size: "M",
    source: ["invoices", "invoices", "list"],
    action: "invoices.open",
  },
];
const SETTINGS_SECTIONS: readonly {
  scope: "user" | "workspace" | "admin";
  entry: { id: string; kind: string; label: string; permission?: string };
  to?: string;
  preference?: string;
}[] = [
  {
    scope: "workspace",
    entry: {
      id: "invoices.currencySetting",
      kind: "select",
      label: "invoices.settings.currency",
      permission: "invoices.manage",
    },
    preference: "invoices.currency",
  },
  {
    scope: "workspace",
    entry: {
      id: "invoices.termsSetting",
      kind: "select",
      label: "invoices.settings.terms",
      permission: "invoices.manage",
    },
    preference: "invoices.terms",
  },
];
const KINDS: readonly {
  id: string;
  label: string;
  message: string;
  channels: readonly string[];
  trigger: { id: string; api?: readonly string[]; action?: string; job?: string };
}[] = [
  {
    id: "invoices.drafted",
    label: "invoices.notify.draftedSetting",
    message: "invoices.notify.drafted",
    channels: ["inApp", "email"],
    trigger: { api: ["invoices", "invoices", "create"], id: "invoices.invoices.create" },
  },
  {
    id: "invoices.paid",
    label: "invoices.notify.paidSetting",
    message: "invoices.notify.paid",
    channels: ["inApp", "email"],
    trigger: {
      api: ["invoices", "invoices", "applyPayments"],
      id: "invoices.invoices.applyPayments",
    },
  },
  {
    id: "invoices.estimateAccepted",
    label: "invoices.notify.acceptedSetting",
    message: "invoices.notify.accepted",
    channels: ["inApp"],
    trigger: { api: ["invoices", "estimates", "accept"], id: "invoices.estimates.accept" },
  },
];
const SHORTCUT_BINDINGS: readonly { id: string; keys: string; action: string; scope: string }[] = [
  { id: "invoices.new", keys: "c", action: "invoices.new", scope: "/invoices" },
  { id: "invoices.open", keys: "g v", action: "invoices.open", scope: "global" },
];
const EMPTY: readonly { to: string; entry: { label: string; action: string } }[] = [
  { to: "/invoices", entry: { label: "invoices.empty.invoicesAction", action: "invoices.new" } },
  {
    to: "/invoices/estimates",
    entry: { label: "invoices.empty.estimatesAction", action: "invoices.newEstimate" },
  },
  {
    to: "/invoices/clients",
    entry: { label: "invoices.empty.clientsAction", action: "invoices.newClient" },
  },
  { to: "/reports", entry: { label: "reports.new.label", action: "reports.new" } },
  { to: "/reports/schedules", entry: { label: "reports.open.label", action: "reports.open" } },
];

describe("slot wiring", () => {
  it("puts each sidebar item in its section, linked to a route that exists", () => {
    for (const { section, item } of SIDEBAR) {
      const placed = NAV.find((s) => s.id === section);
      expect(placed?.items, item.id).toContainEqual(item);
      if (placed?.label) expectCopy(placed.label, section);
      expectCopy(item.label, item.id);
      expectRoute(item.to, item.id);
      if (item.count) expectProcedure(item.count, item.id);
      if (item.permission) expect(PREFERENCES.permissions, item.id).toContain(item.permission);
    }
  });

  it("offers each owner's page its owner's top-bar actions alone, and the quick actions each owner's first", () => {
    for (const { page, offered } of HEADER_PLACES) {
      expect(page === null ? TOP_BAR : HEADER_ACTIONS[page], page ?? "quick actions").toEqual(
        offered,
      );
      if (page !== null) expectRoute(page, page);
      for (const id of offered) expectAction(id, `header ${page ?? "quick actions"}`);
    }
    // A page no owner holds is absent, so the frame offers it none.
    expect(Object.keys(HEADER_ACTIONS).sort()).toEqual(
      HEADER_PLACES.flatMap((p) => (p.page === null ? [] : [p.page])).sort(),
    );
  });

  it("puts each palette action in its section, with its shortcut", () => {
    for (const { section, action } of PALETTE_ACTIONS) {
      expect(PALETTE.find((s) => s.section === section)?.actions, action.id).toContainEqual(action);
      expectCopy(section, action.id);
      expectAction(action.id, `palette ${section}`);
    }
  });

  it("registers each search provider over a list procedure and a detail route that exist", () => {
    for (const provider of SEARCH_PROVIDERS) {
      expect(SEARCH).toContainEqual(expect.objectContaining(provider));
      expectCopy(provider.label, provider.id);
      expectProcedure(provider.list, provider.id);
      expectRoute(provider.to, provider.id);
    }
  });

  it("puts each dashboard widget on the dashboard over a procedure and an action that exist", () => {
    for (const widget of WIDGETS) {
      expect(DASHBOARD).toContainEqual(expect.objectContaining(widget));
      expectCopy(widget.label, widget.id);
      expectProcedure(widget.source, widget.id);
      expectAction(widget.action, widget.id);
    }
  });

  it("puts each settings section under its scope, with its preference and route", () => {
    for (const s of SETTINGS_SECTIONS) {
      expect(SETTINGS[s.scope]).toContainEqual(expect.objectContaining(s.entry));
      expectCopy(s.entry.label, s.entry.id);
      if (s.to) expectRoute(s.to, s.entry.id);
      if (s.preference)
        expect(
          PREFERENCES.settings.map((p) => `${p.scope} ${p.key}`),
          s.entry.id,
        ).toContain(`${s.scope} ${s.preference}`);
    }
  });

  it("registers each notification kind on the API, action or job that raises it", () => {
    for (const { trigger, ...kind } of KINDS) {
      expect(NOTIFICATION_KINDS).toContainEqual(expect.objectContaining(kind));
      expectCopy(kind.label, kind.id);
      expectCopy(kind.message, kind.id);
      if (trigger.job)
        expect((RAISED_BY_JOB as Record<string, unknown>)[kind.id], kind.id).toEqual(
          expect.objectContaining({ job: trigger.job, channels: kind.channels }),
        );
      else
        expect(NOTIFY_BY_API[trigger.id], kind.id).toContainEqual(
          expect.objectContaining({ kind: kind.id, channels: kind.channels }),
        );
      if (trigger.api) expectProcedure(trigger.api, kind.id);
      if (trigger.action) expectAction(trigger.action, kind.id);
    }
  });

  it("binds each shortcut to an action that exists, on the route it is scoped to", () => {
    for (const shortcut of SHORTCUT_BINDINGS) {
      expect(SHORTCUTS).toContainEqual(shortcut);
      expectAction(shortcut.action, shortcut.id);
      if (shortcut.scope !== "global") expectRoute(shortcut.scope, shortcut.id);
    }
  });

  it("gives each empty state its action on the route it belongs to", () => {
    for (const { to, entry } of EMPTY) {
      expect(EMPTY_STATES[to], to).toEqual(entry);
      expectRoute(to, to);
      expectCopy(entry.label, to);
      expectAction(entry.action, to);
    }
  });
});
