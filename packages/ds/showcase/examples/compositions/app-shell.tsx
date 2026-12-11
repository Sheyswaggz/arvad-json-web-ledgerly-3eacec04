import { config } from "../../../src/compositions/config.js";
import { DownloadIcon, PlusIcon, ShareIcon } from "../../../src/icons/index.js";
import { AppShell, Button, Container, Heading, Stack, Surface, Text, WorkspaceSwitcher, type NavSection, type TemplateId } from "../../../src/index.js";
import type { Example } from "../../types.js";

const current = `/${config.navigation.destinations[0].id}`;
const locales = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
];
const perTemplate: Partial<Record<string, string>> = (config.header as { templates?: Partial<Record<string, string>> }).templates ?? {};
const minimal = config.templates.find((t) => perTemplate[t] === "minimal") as TemplateId | undefined;

// An app with several areas: its destinations in groups with live counts, a workspace switcher, and its
// own records first in search. The page is short, so the frame still fills the screen.
const sections: NavSection[] = [
  { id: "today", items: [{ id: "inbox", label: "Inbox", href: "/inbox", icon: "inbox", count: { value: 5, label: "5 unread messages" } }] },
  {
    id: "work",
    label: "Work",
    items: [
      { id: "jobs", label: "Jobs", href: "/jobs", icon: "briefcase", count: { value: 3, label: "3 jobs due today" } },
      { id: "schedule", label: "Schedule", href: "/schedule", icon: "calendar" },
    ],
  },
  {
    id: "money",
    label: "Money",
    items: [
      { id: "quotes", label: "Quotes", href: "/quotes", icon: "file-text" },
      { id: "invoices", label: "Invoices", href: "/invoices", icon: "receipt" },
    ],
  },
];
const search = [
  {
    id: "jobs",
    title: "Jobs",
    items: [
      { id: "job-1042", label: "Boiler service, 14 Elm Row", href: "/jobs/1042" },
      { id: "job-1043", label: "Leak repair, Linden Bakery", href: "/jobs/1043" },
    ],
  },
];

// An app with nine modules, most with pages of their own: more links than any bar holds, so the top bar moves
// the rest into More and the bottom bar into its More sheet.
const modules: NavSection[] = [
  {
    id: "modules",
    items: [
      { id: "inbox", label: "Inbox", href: "/inbox", icon: "inbox", count: { value: 6, label: "6 unread messages" } },
      {
        id: "work",
        label: "Work",
        href: "/work",
        icon: "list-checks",
        children: [
          { id: "my-work", label: "My work", href: "/work/mine" },
          { id: "all-tasks", label: "All tasks", href: "/work/tasks" },
          { id: "board", label: "Board", href: "/work/board", count: { value: 5, label: "5 cards in review" } },
        ],
      },
      {
        id: "sales",
        label: "Sales",
        href: "/sales",
        icon: "users",
        children: [
          { id: "contacts", label: "Contacts", href: "/sales/contacts" },
          { id: "deals", label: "Deals", href: "/sales/deals" },
        ],
      },
      { id: "docs", label: "Docs", href: "/docs", icon: "file-text" },
      { id: "meetings", label: "Meetings", href: "/meetings", icon: "calendar" },
      {
        id: "billing",
        label: "Billing",
        href: "/billing",
        icon: "receipt",
        children: [
          { id: "invoices", label: "Invoices", href: "/billing/invoices" },
          { id: "payouts", label: "Payouts", href: "/billing/payouts" },
        ],
      },
      { id: "analytics", label: "Analytics", href: "/analytics", icon: "chart-line" },
      { id: "email", label: "Email marketing", href: "/email", icon: "mail" },
      { id: "automate", label: "Automate", href: "/automate", icon: "zap" },
    ],
  },
];

// A notice strip under the header, full width on a sunken surface, its words on the page's margins.
function NoticeStrip() {
  return (
    <Surface surface="sunken" padding="none" corner="none" data-notice-strip="">
      <Container width="app" spacing="inset">
        <Stack direction="row" justify="between" align="center" gap="md" wrap="wrap">
          <Text role="body.sm" tone="secondary">
            You are viewing sample data. Changes stay in your own copy.
          </Text>
          <Button emphasis="text" size="sm">
            Reset sample data
          </Button>
        </Stack>
      </Container>
    </Surface>
  );
}

function Page({ title, body }: { title: string; body: string }) {
  return (
    <Container width="app" spacing="section">
      <Stack gap="md">
        <Heading level={1} role="headline.md">
          {title}
        </Heading>
        <Text as="p" tone="secondary">
          {body}
        </Text>
      </Stack>
    </Container>
  );
}

export default [
  {
    name: "Shell",
    pageLevel: true,
    render: () => (
      <AppShell currentPath={current} locales={locales} user={{ name: "Amara Okafor" }} counts={{ notifications: 3 }}>
        <Page title="Welcome back, Amara" body="Pick up where you left off: you are 60% through Foundations of Data Analysis." />
      </AppShell>
    ),
  },
  {
    name: "App with grouped navigation",
    pageLevel: true,
    render: () => (
      <AppShell
        currentPath="/jobs"
        sections={sections}
        search={search}
        user={{ name: "Tomás Rivera" }}
        workspaceSwitcher={
          <WorkspaceSwitcher
            workspaces={[
              { id: "northfield", name: "Northfield Repairs" },
              { id: "harbour", name: "Harbour Street Studio" },
            ]}
            value="northfield"
            onChange={() => {}}
          />
        }
      >
        <Page title="Jobs" body="Three jobs are due today. Open one to see the address, the parts and the customer's notes." />
      </AppShell>
    ),
  },
  {
    name: "Page actions",
    pageLevel: true,
    render: () => (
      <AppShell
        currentPath="/jobs"
        sections={sections}
        search={search}
        user={{ name: "Tomás Rivera" }}
        workspaceSwitcher={
          <WorkspaceSwitcher
            workspaces={[
              { id: "northfield", name: "Northfield Repairs" },
              { id: "harbour", name: "Harbour Street Studio" },
            ]}
            value="northfield"
            onChange={() => {}}
          />
        }
        actions={{
          primary: { id: "new-job", label: "New job", icon: <PlusIcon />, onAction: () => {} },
          secondary: [
            { id: "export", label: "Export jobs", icon: <DownloadIcon />, onAction: () => {} },
            { id: "share", label: "Share schedule", icon: <ShareIcon />, href: "#share" },
          ],
        }}
      >
        <Page title="Jobs" body="New job opens the booking form; the other actions sit in More options on smaller screens." />
      </AppShell>
    ),
  },
  {
    name: "Focused flow",
    pageLevel: true,
    render: () => (
      <AppShell
        template={minimal}
        currentPath={current}
      >
        <Page title="Checkout" body="Review your plan and payment details. You can cancel any time from your account." />
      </AppShell>
    ),
  },
  {
    // The grouped app above while its destinations load: five places and the switcher's, at the widths
    // the loaded containers take.
    name: "Navigation loading",
    pageLevel: true,
    render: () => (
      <AppShell currentPath="/jobs" user={{ name: "Tomás Rivera" }} navigationState="loading" loadingDestinations={5} loadingSwitcher>
        <Page title="Jobs" body="Three jobs are due today. Open one to see the address, the parts and the customer's notes." />
      </AppShell>
    ),
  },
  {
    name: "App with many modules",
    pageLevel: true,
    render: () => (
      <AppShell
        currentPath="/work/tasks"
        sections={modules}
        user={{ name: "Tomás Rivera" }}
        workspaceSwitcher={
          <WorkspaceSwitcher
            workspaces={[
              { id: "northfield", name: "Northfield Repairs" },
              { id: "harbour", name: "Harbour Street Studio" },
            ]}
            value="northfield"
            onChange={() => {}}
          />
        }
      >
        <NoticeStrip />
        <Page title="All tasks" body="Every task across projects. Filter, sort and save the result as a view." />
      </AppShell>
    ),
  },
] satisfies Example[];
