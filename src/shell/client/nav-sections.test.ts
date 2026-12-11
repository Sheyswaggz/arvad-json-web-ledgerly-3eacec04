import { describe, expect, it } from "vitest";
import {
  behindMore,
  compactSections,
  flatWidths,
  loadingPlaces,
  ownerInView,
  type PlacedSection,
  type Width,
} from "./nav-sections";

const labels = { more: "More", settings: "Settings" };
const link = (id: string, href: string, secondary = false) => ({
  id,
  label: id,
  href,
  icon: "list",
  ...(secondary ? { secondary: true } : {}),
});
const sections: PlacedSection[] = [
  { id: "shell.home", items: [link("Dashboard", "/dashboard")] },
  {
    id: "crm.sales",
    label: "Sales",
    entry: {
      label: "Sales",
      icon: "briefcase",
      href: "/crm/deals",
      paths: ["/crm/deals", "/crm/deals/$dealId", "/crm/pipelines", "/crm/fields"],
    },
    items: [
      link("Pipeline", "/crm/deals"),
      link("Contacts", "/crm/contacts"),
      link("Pipelines", "/crm/pipelines", true),
    ],
  },
  {
    id: "helpdesk.support",
    label: "Support",
    entry: {
      label: "Support",
      icon: "inbox",
      href: "/helpdesk",
      paths: ["/helpdesk", "/helpdesk/macros"],
    },
    items: [
      link("Ticket inbox", "/helpdesk"),
      link("Macros", "/helpdesk/macros", true),
      link("SLA targets", "/helpdesk/sla", true),
    ],
  },
  {
    id: "shell.nav",
    items: [
      link("Inbox", "/inbox"),
      link("Settings", "/settings", true),
      link("Audit log", "/audit", true),
    ],
  },
];
const ids = (out: ReturnType<typeof compactSections>) =>
  out.map((s) => [
    s.label ?? "",
    s.items.map((i) => (i.children ? [i.label, i.children.map((c) => c.label)] : i.label)),
  ]);
const entry = (out: ReturnType<typeof compactSections>, label: string) =>
  out[0]!.items.find((i) => i.label === label)!;
const many: PlacedSection = {
  id: "invoices.billing",
  label: "Billing",
  entry: {
    label: "Billing",
    icon: "receipt",
    href: "/invoices",
    paths: ["/invoices", "/invoices/aging", "/invoices/taxes"],
  },
  items: [
    link("Invoices", "/invoices"),
    link("Estimates", "/invoices/estimates"),
    link("Clients", "/invoices/clients"),
    link("Payments", "/invoices/payments"),
    link("Recurring", "/invoices/recurring"),
    link("Aging", "/invoices/aging", true),
    link("Tax rates", "/invoices/taxes", true),
  ],
};
const withMany = [...sections.slice(0, 3), many, sections[3]!];

describe("compactSections", () => {
  it("draws one group: the home, the inbox and one parent entry per owner with its pages as children", () => {
    expect(ids(compactSections(sections, "/dashboard", "/dashboard", labels))).toEqual([
      [
        "",
        [
          "Dashboard",
          "Inbox",
          ["Sales", ["Pipeline", "Contacts", "Pipelines"]],
          ["Support", ["Ticket inbox", "Macros", "SLA targets"]],
        ],
      ],
    ]);
  });

  it("keeps each entry's own address on the owner's first page, for the bottom bar", () => {
    const out = compactSections(sections, "/helpdesk", "/helpdesk", labels);
    expect(entry(out, "Support").href).toBe("/helpdesk");
    expect(entry(out, "Sales").href).toBe("/crm/deals");
  });

  it("puts an owner's secondary pages behind one More child when its pages do not fit", () => {
    const out = compactSections(withMany, "/invoices", "/invoices", labels);
    const billing = entry(out, "Billing");
    expect(billing.children!.map((c) => c.label)).toEqual([
      "Invoices",
      "Estimates",
      "Clients",
      "Payments",
      "Recurring",
      "More",
    ]);
    expect(billing.children![5]!.href).toBe("/invoices/aging");
  });

  it("on a secondary page behind More, names the More child after that page and points it there", () => {
    const out = compactSections(withMany, "/invoices/taxes", "/invoices/taxes", labels);
    expect(entry(out, "Billing").children![5]).toEqual({
      id: "invoices.billing.more",
      label: "Tax rates",
      href: "/invoices/taxes",
    });
    expect(ids(out)).toHaveLength(1);
  });

  it("on an owner's page no child holds, gives the entry that page's address so it opens with no child current", () => {
    const out = compactSections(sections, "/crm/fields", "/crm/fields", labels);
    expect(entry(out, "Sales").href).toBe("/crm/fields");
    expect(entry(out, "Support").href).toBe("/helpdesk");
    // A detail page below a child stays with that child.
    expect(
      entry(compactSections(sections, "/crm/deals/$dealId", "/crm/deals/d1", labels), "Sales").href,
    ).toBe("/crm/deals");
  });

  it("draws the shell's admin pages as a Settings section only while one of them is the page", () => {
    const out = compactSections(sections, "/audit", "/audit", labels);
    expect(ids(out)[1]).toEqual(["Settings", ["Settings", "Audit log"]]);
    expect(compactSections(sections, "/inbox", "/inbox", labels)).toHaveLength(1);
  });

  it("leaves a one-owner app's sections as they are", () => {
    const one = sections.map(({ entry: _entry, ...s }) => ({
      ...s,
      items: s.items.map(({ secondary: _s, ...i }) => i),
    }));
    expect(ids(compactSections(one, "/helpdesk", "/helpdesk", labels))).toEqual(
      one.map((s) => [s.label ?? "", s.items.map((i) => i.label)]),
    );
  });
});

describe("behindMore", () => {
  it("keeps nothing behind More while every page fits, and else all but the first five primary pages", () => {
    expect(behindMore(sections[2]!.items)).toEqual([]);
    expect(behindMore(many.items).map((i) => i.label)).toEqual(["Aging", "Tax rates"]);
    const crowded = Array.from({ length: 7 }, (_, n) => link(`P${n}`, `/p${n}`));
    expect(behindMore(crowded).map((i) => i.label)).toEqual(["P5", "P6"]);
  });
});

describe("loadingPlaces", () => {
  it("counts the top group of an app of several owners, and every item otherwise", () => {
    const nav = sections.map((s) => ({
      ...s,
      items: s.items.map((i) => ({
        ...(i.secondary ? { secondary: true as const } : {}),
      })),
    }));
    expect(loadingPlaces(nav)).toBe(4);
    expect(loadingPlaces(nav.map(({ entry: _e, ...s }) => s))).toBe(10);
  });
});

describe("flatWidths", () => {
  it("names the widths whose container lists owners only: the bottom bar and the top bar", () => {
    expect(flatWidths({ compact: "drawer", medium: "rail", expanded: "sidebar" })).toEqual([]);
    expect(flatWidths({ compact: "bottom-nav", medium: "rail", expanded: "top" })).toEqual([
      "compact",
      "expanded",
    ]);
    expect(flatWidths({ compact: "drawer", medium: "top", expanded: "top" })).toEqual([
      "medium",
      "expanded",
    ]);
    expect(flatWidths({ compact: "bottom-nav", medium: "drawer", expanded: "rail" })).toEqual([
      "compact",
    ]);
  });
});

describe("ownerInView", () => {
  it("gives the owner of the page in view and its pages as the sidebar lists them, the page current", () => {
    const owner = ownerInView(sections, "/crm/contacts", "/crm/contacts", "More");
    expect(owner).toEqual({
      id: "crm.sales",
      label: "Sales",
      children: [
        { id: "Pipeline", label: "Pipeline", href: "/crm/deals" },
        { id: "Contacts", label: "Contacts", href: "/crm/contacts" },
        { id: "Pipelines", label: "Pipelines", href: "/crm/pipelines" },
      ],
      current: "Contacts",
    });
  });

  it("holds a record page under its list and a setup page under its entry", () => {
    expect(ownerInView(sections, "/crm/deals/$dealId", "/crm/deals/d1", "More")?.current).toBe(
      "Pipeline",
    );
    expect(ownerInView(sections, "/crm/fields", "/crm/fields", "More")).toMatchObject({
      id: "crm.sales",
    });
    expect(ownerInView(sections, "/crm/fields", "/crm/fields", "More")?.current).toBeUndefined();
  });

  it("is null on a page no owner holds and in an app of one owner", () => {
    expect(ownerInView(sections, "/dashboard", "/dashboard", "More")).toBeNull();
    expect(ownerInView(sections, "/inbox", "/inbox", "More")).toBeNull();
    const single = sections.map(({ entry: _entry, ...s }) => s);
    expect(ownerInView(single, "/crm/contacts", "/crm/contacts", "More")).toBeNull();
  });

  it("is null for an owner with one page, which its entry already opens", () => {
    const one: PlacedSection = {
      id: "docs.docs",
      label: "Docs",
      entry: { label: "Docs", icon: "file", href: "/docs", paths: ["/docs"] },
      items: [link("Docs home", "/docs")],
    };
    expect(ownerInView([...sections, one], "/docs", "/docs", "More")).toBeNull();
  });
});

/** An app of `count` owners, each with three pages and a setup page behind its entry. */
function ownersOf(count: number): PlacedSection[] {
  const several = count > 1;
  return [
    { id: "shell.home", items: [link("Dashboard", "/dashboard")] },
    ...Array.from({ length: count }, (_, n): PlacedSection => ({
      id: `m${n}.main`,
      label: `Module ${n}`,
      ...(several
        ? {
            entry: {
              label: `Module ${n}`,
              icon: "list",
              href: `/m${n}`,
              paths: [`/m${n}`, `/m${n}/b`, `/m${n}/c`, `/m${n}/setup`],
            },
          }
        : {}),
      items: [link(`m${n} a`, `/m${n}`), link(`m${n} b`, `/m${n}/b`), link(`m${n} c`, `/m${n}/c`)],
    })),
    { id: "shell.nav", items: [link("Inbox", "/inbox")] },
  ];
}

const LAYOUTS = [
  { compact: "drawer", medium: "rail", expanded: "sidebar" },
  { compact: "bottom-nav", medium: "rail", expanded: "top" },
  { compact: "drawer", medium: "top", expanded: "top" },
  { compact: "bottom-nav", medium: "drawer", expanded: "rail" },
] as const;
const WIDTHS: Width[] = ["compact", "medium", "expanded"];

describe("every owner page is one step away at every width", () => {
  for (const layout of LAYOUTS)
    for (const count of [1, 4, 8])
      it(`${Object.values(layout).join("/")} with ${count} owner${count > 1 ? "s" : ""}`, () => {
        const placed = ownersOf(count);
        const flat = flatWidths(layout);
        for (const width of WIDTHS)
          for (let n = 0; n < count; n++)
            for (const path of [`/m${n}`, `/m${n}/b`, `/m${n}/c`]) {
              const nav = compactSections(placed, path, path, labels);
              const top = nav.flatMap((s) => s.items);
              // The sidebar, the rail and the drawer list an entry's children; the top and bottom bars list the
              // top level only, and the row of the owner's pages shows there.
              const listed = flat.includes(width)
                ? [
                    ...top.map((i) => i.href),
                    ...(ownerInView(placed, path, path, "More")?.children.map((c) => c.href) ?? []),
                  ]
                : top.flatMap((i) => [i.href, ...(i.children ?? []).map((c) => c.href)]);
              for (const page of [`/m${n}`, `/m${n}/b`, `/m${n}/c`])
                expect(listed, `${width} on ${path}: ${page}`).toContain(page);
            }
      });
});
