import { config } from "../../../src/compositions/config.js";
import {
  Container,
  Heading,
  BottomNav,
  NavDrawer,
  NavigationRail,
  Sidebar,
  WorkspaceSwitcher,
  navigationOptions,
  type NavSection,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const current = `/${config.navigation.destinations[0].id}`;

// An app with several areas passes its own destinations, grouped, with live counts.
const sections: NavSection[] = [
  {
    id: "today",
    items: [
      { id: "home", label: "Home", href: "/home", icon: "home" },
      { id: "inbox", label: "Inbox", href: "/inbox", icon: "inbox", count: { value: 12, label: "12 unread messages" } },
    ],
  },
  {
    id: "work",
    label: "Work",
    items: [
      { id: "tasks", label: "Tasks", href: "/tasks", icon: "list-checks", count: { value: 4, label: "4 open tasks" } },
      { id: "calendar", label: "Calendar", href: "/calendar", icon: "calendar" },
      { id: "files", label: "Files", href: "/files", icon: "folder" },
    ],
  },
  {
    id: "money",
    label: "Money",
    items: [
      { id: "invoices", label: "Invoices", href: "/invoices", icon: "receipt", count: { value: 2, label: "2 overdue invoices" } },
      { id: "customers", label: "Customers", href: "/customers", icon: "users" },
    ],
  },
];

// A multi-module app: each module is one parent entry whose pages open in place under it.
const modules: NavSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", href: "/home", icon: "home" },
      {
        id: "sales",
        label: "Sales",
        href: "/sales",
        icon: "users",
        children: [
          { id: "contacts", label: "Contacts", href: "/sales/contacts" },
          { id: "deals", label: "Deals", href: "/sales/deals", count: { value: 3, label: "3 deals closing this week" } },
          { id: "companies", label: "Companies", href: "/sales/companies" },
          { id: "forecasts", label: "Pipeline forecasts", href: "/sales/forecasts" },
        ],
      },
      {
        id: "support",
        label: "Support",
        href: "/support",
        icon: "inbox",
        count: { value: 5, label: "5 open tickets" },
        children: [
          { id: "tickets", label: "Tickets", href: "/support/tickets", count: { value: 5, label: "5 open tickets" } },
          { id: "customers", label: "Customers", href: "/support/customers" },
        ],
      },
      { id: "files", label: "Files", href: "/files", icon: "folder" },
    ],
  },
];

const examples: Example[] = [
  {
    name: "Bottom navigation",
    render: () => (
      <div className="showcase-stack">
        {navigationOptions.style.map((style) => (
          <BottomNav
            key={style}
            frame="inline"
            style={style}
            currentPath={current}
          />
        ))}

      </div>
    ),
  },
  {
    name: "Centre action and selected labels",
    pageLevel: true,
    render: () => (
      <BottomNav
          frame="inline"
          labels="selected"
          slots={4}
          currentPath={current}
          centerAction={{
            icon: "plus",
            label: "Add a course",
            target: { kind: "action", action: "open-search" },
          }}
        />
    ),
  },
  {
    name: "Rail",
    render: () => (
      <div className="showcase-row">
        <NavigationRail currentPath={current} />
      </div>
    ),
  },
  {
    name: "Sidebar",
    render: () => (
      <div className="showcase-row">
        <Sidebar currentPath={current} />
        <Sidebar currentPath={current} surface="default" logo="mark" />
      </div>
    ),
  },
  {
    name: "Grouped sections with counts",
    render: () => (
      <div className="showcase-row">
        <Sidebar sections={sections} currentPath="/tasks" />
        <NavigationRail sections={sections} currentPath="/tasks" />
        <NavDrawer frame="inline" sections={sections} currentPath="/tasks" />
      </div>
    ),
  },
  {
    // Deals is the current page: Sales opens over it; Support stays closed until someone opens it.
    name: "Modules with pages",
    render: () => (
      <div className="showcase-row">
        <Sidebar sections={modules} currentPath="/sales/deals" />
        <NavigationRail sections={modules} currentPath="/sales/deals" />
        <NavDrawer frame="inline" sections={modules} currentPath="/sales/deals" />
        <BottomNav frame="inline" sections={modules} currentPath="/sales/deals" />
      </div>
    ),
  },
  {
    name: "Bottom navigation with counts",
    render: () => (
      <div className="showcase-stack">
        <BottomNav frame="inline" sections={sections} currentPath="/tasks" />
      </div>
    ),
  },
  {
    name: "Workspace switcher",
    render: () => (
      <div className="showcase-row">
        <WorkspaceSwitcher
          workspaces={[
            { id: "harbour", name: "Harbour Street Studio", detail: "Owner" },
            { id: "northfield", name: "Northfield Repairs", detail: "Member, 6 people" },
            { id: "linden", name: "Linden Bakery", detail: "Member, 3 people" },
          ]}
          value="harbour"
          onChange={() => {}}
          onCreate={() => {}}
        />
        <Sidebar
          sections={sections}
          currentPath="/tasks"
          top={
            <WorkspaceSwitcher
              workspaces={[
                { id: "harbour", name: "Harbour Street Studio" },
                { id: "northfield", name: "Northfield Repairs" },
              ]}
              value="northfield"
              onChange={() => {}}
            />
          }
        />
      </div>
    ),
  },
  {
    name: "Drawer and sheet",
    render: () => (
      <div className="showcase-row">
        <NavDrawer frame="inline" currentPath={current} />
        <NavDrawer frame="inline" kind="sheet" currentPath={current} />
      </div>
    ),
  },
];

// Each page-level example renders alone in its own document, so it carries the page's one h1.
const pageHeading = (name: string) => (
  <main>
    <Container width="app" spacing="section">
      <Heading level={1} role="headline.sm">
        {`Navigation: ${name}`}
      </Heading>
    </Container>
  </main>
);

export default examples.map((ex) =>
  ex.pageLevel
    ? {
        ...ex,
        render: () => (
          <>
            {pageHeading(ex.name)}
            {ex.render()}
          </>
        ),
      }
    : ex,
) satisfies Example[];
