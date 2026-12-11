import { useState } from "react";
import {
  BookIcon,
  FileTextIcon,
  GraduationCapIcon,
  SettingsIcon,
  UserIcon,
} from "../../../src/icons/index.js";
import {
  Button,
  CommandPalette,
  Text,
  type CommandItem,
  type CommandSection,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const RECENT: CommandItem[] = [
  {
    id: "r-writing",
    label: "Writing for the Web",
    description: "Week 2 · Plain language",
    href: "#writing",
  },
  { id: "r-grades", label: "Grades", href: "#grades" },
];

const SECTIONS: CommandSection[] = [
  {
    id: "courses",
    title: "Courses",
    items: [
      {
        id: "ml",
        label: "Data Analysis Foundations",
        description: "Northfield Institute · 3 courses",
        icon: <GraduationCapIcon />,
        href: "#ml",
      },
      {
        id: "sql",
        label: "Databases in Practice",
        description: "Harbour College · 4 weeks",
        icon: <BookIcon />,
        href: "#sql",
        keywords: ["sql", "data"],
      },
    ],
  },
  {
    id: "actions",
    title: "Actions",
    items: [
      {
        id: "profile",
        label: "Edit profile",
        icon: <UserIcon />,
        shortcut: "⌘P",
      },
      {
        id: "settings",
        label: "Open settings",
        icon: <SettingsIcon />,
        shortcut: "⌘,",
      },
    ],
  },
];

// The app's own records, as a server search would return them for a query: matched on fields the
// palette cannot see (an invoice's customer), so the palette lists them as they come.
const INVOICES = [
  { id: "inv-2041", label: "Invoice 2041", description: "Linden Bakery · due 12 March", customer: "linden bakery" },
  { id: "inv-2042", label: "Invoice 2042", description: "Elm Row Dental · paid", customer: "elm row dental" },
  { id: "inv-2050", label: "Invoice 2050", description: "Linden Bakery · draft", customer: "linden bakery" },
];
const invoicesFor = (query: string): CommandSection => {
  const q = query.trim().toLowerCase();
  return {
    id: "invoices",
    title: "Invoices",
    matched: true,
    items: q.length < 2 ? [] : INVOICES.filter((i) => i.customer.includes(q)).map((i) => ({ id: i.id, label: i.label, description: i.description, icon: <FileTextIcon />, href: `#${i.id}` })),
  };
};

function SearchFromTypedText() {
  const [query, setQuery] = useState("linden");
  return (
    <div className="showcase-stack">
      <div className="showcase-row">
        <Button emphasis="text" onPress={() => setQuery("elm row")}>
          Search for Elm Row
        </Button>
        <Button emphasis="text" onPress={() => setQuery("")}>
          Clear the search
        </Button>
      </div>
      <Text as="p" tone="secondary">
        {query ? `Searching invoices for “${query}”` : "Type a customer to search invoices"}
      </Text>
      <CommandPalette frame="inline" query={query} onQueryChange={setQuery} sections={[invoicesFor(query), ...SECTIONS]} />
    </div>
  );
}

export default [
  {
    name: "Before typing",
    render: () => (
      <CommandPalette frame="inline" recent={RECENT} sections={SECTIONS} />
    ),
  },
  {
    name: "Results",
    render: () => (
      <CommandPalette
        frame="inline"
        defaultQuery="data"
        recent={RECENT}
        sections={SECTIONS}
      />
    ),
  },
  {
    name: "No results",
    render: () => (
      <CommandPalette
        frame="inline"
        defaultQuery="quantum cooking"
        sections={SECTIONS}
      />
    ),
  },
  {
    name: "Search driven by the app",
    render: () => <SearchFromTypedText />,
  },
] satisfies Example[];
