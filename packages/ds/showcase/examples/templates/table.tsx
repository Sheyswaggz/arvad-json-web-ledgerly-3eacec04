import { useEffect, useState, type ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import { UserPlusIcon } from "../../../src/icons/index.js";
import {
  Badge,
  SegmentedControl,
  Select,
  SelectItem,
  TableTemplate,
  type TableTemplateColumn,
  type TableTemplateProps,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

// A spot illustration as an app's image pipeline would draw it: an empty tray in the system's colours.
const emptyArt = (
  <svg viewBox="0 0 240 180" width="240" height="180" role="img" aria-label="An empty tray" data-empty-art="">
    <ellipse cx="120" cy="150" rx="84" ry="12" fill="var(--ds-color-surface-container-high)" />
    <path d="M52 92h136l-14 52H66Z" fill="var(--ds-color-primary-container)" />
    <path d="M70 60h100l18 32H52Z" fill="var(--ds-color-primary-fill)" />
  </svg>
);

type Learner = {
  id: string;
  name: string;
  course: string;
  progress: number;
  lastActive: string;
  status: "On track" | "Behind" | "Completed" | "At risk";
};

const TONE = {
  "On track": "info",
  Behind: "warning",
  Completed: "success",
  "At risk": "danger",
} as const;

const COLUMNS: TableTemplateColumn<Learner>[] = [
  { id: "name", label: "Learner", sortable: true, isRowHeader: true },
  { id: "course", label: "Course", sortable: true, narrow: true },
  {
    id: "progress",
    label: "Progress",
    numeric: true,
    sortable: true,
    render: (r) => `${r.progress}%`,
  },
  { id: "lastActive", label: "Last active", sortable: true, short: true },
  {
    id: "status",
    label: "Status",
    short: true,
    narrow: true,
    render: (r) => (
      <Badge kind="label" emphasis="tonal" tone={TONE[r.status]}>
        {r.status}
      </Badge>
    ),
  },
];

const ROWS: Learner[] = [
  {
    id: "1",
    name: "Amara Okafor",
    course: "Machine Learning",
    progress: 92,
    lastActive: "2026-03-11",
    status: "On track",
  },
  {
    id: "2",
    name: "Kenji Watanabe",
    course: "Data Analytics",
    progress: 48,
    lastActive: "2026-03-04",
    status: "Behind",
  },
  {
    id: "3",
    name: "Lucía Fernández",
    course: "UX Design",
    progress: 100,
    lastActive: "2026-03-10",
    status: "Completed",
  },
  {
    id: "4",
    name: "Priya Raman",
    course: "Programming Foundations",
    progress: 67,
    lastActive: "2026-03-11",
    status: "On track",
  },
  {
    id: "5",
    name: "Noah Schmidt",
    course: "Cloud Fundamentals",
    progress: 12,
    lastActive: "2026-02-21",
    status: "At risk",
  },
  {
    id: "6",
    name: "Fatima Zahra",
    course: "Project Management",
    progress: 81,
    lastActive: "2026-03-09",
    status: "On track",
  },
];

const DATA: TableTemplateProps<Learner> = {
  title: "Learners",
  description: "Everyone enrolled through your team plan.",
  tableLabel: "Learners",
  columns: COLUMNS,
  rows: ROWS,
  total: 128,
  searchLabel: "Search learners",
  searchPlaceholder: "Name or course",
  filter: {
    label: "Status",
    options: [
      { id: "all", label: "All statuses" },
      { id: "track", label: "On track" },
      { id: "risk", label: "At risk" },
    ],
  },
  primaryAction: { label: "Invite learners", icon: <UserPlusIcon /> },
  defaultSort: { column: "progress", direction: "descending" },
  bulkActions: [
    { id: "remind", label: "Send reminder" },
    { id: "export", label: "Export" },
  ],
  page: 1,
  pageCount: 22,
};

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "table");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="table" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar}>
    {body}
  </AppShell>
);

/** Rows land first; each learner's mentor comes from a second source a moment later, read by a column. */
function LateColumnData() {
  const [mentors, setMentors] = useState<Record<string, string>>({});
  useEffect(() => {
    const timer = setTimeout(() => setMentors({ "1": "Hannah Whitfield", "2": "Priya Raman", "3": "Ethan Clarke", "4": "Sofia Lindgren", "5": "Aiko Tanaka", "6": "Kenji Watanabe" }), 800);
    return () => clearTimeout(timer);
  }, []);
  const columns: TableTemplateColumn<Learner>[] = [
    ...COLUMNS.slice(0, 2),
    { id: "mentor", label: "Mentor", short: true, render: (row) => mentors[row.id] ?? "Not assigned" },
  ];
  return page(<TableTemplate {...DATA} title="Mentors" columns={columns} bulkActions={undefined} />);
}

export default [
  {
    name: "Sortable, two rows selected",
    pageLevel: true,
    render: () =>
      page(
        <TableTemplate
          {...DATA}
          defaultSelectedIds={["2", "5"]}
          filters={
            <Select label="Course" defaultValue="all">
              <SelectItem id="all">All courses</SelectItem>
              <SelectItem id="stats">Statistics</SelectItem>
              <SelectItem id="data">Data Science</SelectItem>
            </Select>
          }
          view={
            <SegmentedControl
              aria-label="View"
              defaultValue="table"
              options={[
                { id: "table", label: "Table" },
                { id: "cards", label: "Cards" },
              ]}
            />
          }
        />,
      ),
  },
  {
    name: "Loading",
    pageLevel: true,
    render: () => page(<TableTemplate {...DATA} title="Invoices" state="loading" />),
  },
  {
    name: "Empty",
    pageLevel: true,
    render: () => page(<TableTemplate {...DATA} title="Archived" state="empty" emptyIllustration={emptyArt} />),
  },
  {
    // A search that matches nothing: the empty state offers to clear it instead of the page's action.
    name: "No matches",
    pageLevel: true,
    render: () => page(<TableTemplate {...DATA} title="Learners" query="Quentin" emptyIllustration={emptyArt} />),
  },
  {
    name: "Error",
    pageLevel: true,
    render: () => page(
      <TableTemplate
        {...DATA}
        title="Payouts"
        state="error"
        onRetry={() => {}}
      />
    ),
  },
  {
    // A column reads data that arrives after the rows: its cells update when it lands.
    name: "Column data that arrives later",
    pageLevel: true,
    render: () => <LateColumnData />,
  },
] satisfies Example[];
