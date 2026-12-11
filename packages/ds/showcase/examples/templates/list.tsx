import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import { ClockIcon, StarIcon } from "../../../src/icons/index.js";
import { ListTemplate, type ListTemplateProps } from "../../../src/index.js";
import type { Example } from "../../types.js";

// A spot illustration as an app's image pipeline would draw it: an empty tray in the system's colours.
const emptyArt = (
  <svg viewBox="0 0 240 180" width="240" height="180" role="img" aria-label="An empty tray" data-empty-art="">
    <ellipse cx="120" cy="150" rx="84" ry="12" fill="var(--ds-color-surface-container-high)" />
    <path d="M52 92h136l-14 52H66Z" fill="var(--ds-color-primary-container)" />
    <path d="M70 60h100l18 32H52Z" fill="var(--ds-color-primary-fill)" />
  </svg>
);

const scene = (sky: string, hill: string, sun: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><rect width="160" height="90" fill="${sky}"/><circle cx="118" cy="30" r="13" fill="${sun}"/><path d="M0 70 Q40 40 80 62 T160 52 V90 H0z" fill="${hill}"/></svg>`,
  )}`;

const Meta = ({ rating, hours }: { rating: string; hours: string }) => (
  <>
    <StarIcon /> {rating} · <ClockIcon /> {hours}
  </>
);

const DATA: ListTemplateProps = {
  title: "Data science courses",
  description:
    "Learn to analyse data, build models and communicate what you find.",
  total: 248,
  searchLabel: "Search courses",
  searchPlaceholder: "Python, statistics, SQL…",
  sortOptions: [
    { id: "relevant", label: "Most relevant" },
    { id: "rated", label: "Highest rated" },
    { id: "new", label: "Newest" },
  ],
  facets: [
    {
      id: "level",
      label: "Level",
      options: [
        { id: "beginner", label: "Beginner", count: 132 },
        { id: "intermediate", label: "Intermediate", count: 87 },
        { id: "advanced", label: "Advanced", count: 29 },
      ],
    },
    {
      id: "duration",
      label: "Duration",
      options: [
        { id: "short", label: "Under 10 hours", count: 64 },
        { id: "medium", label: "1–4 weeks", count: 118 },
        { id: "long", label: "1–3 months", count: 66 },
      ],
    },
  ],
  defaultFilters: { level: ["beginner"], duration: [] },
  bulkActions: [
    { id: "save", label: "Save" },
    { id: "compare", label: "Compare" },
  ],
  page: 1,
  pageCount: 12,
  items: [
    {
      id: "py",
      eyebrow: "Westbrook University",
      title: "Programming Foundations",
      description: "Variables, loops, files and web data in Python 3.",
      href: "#py",
      image: { src: scene("#7fb2e5", "#2e6b4f", "#f6c453"), alt: "" },
      meta: <Meta rating="4.8" hours="32 h" />,
      badge: "Bestseller",
    },
    {
      id: "stats",
      eyebrow: "Alder University",
      title: "Statistics with R",
      description: "Probability, inference and regression with real datasets.",
      href: "#stats",
      image: { src: scene("#f2a481", "#6b3e75", "#ffe08a"), alt: "" },
      meta: <Meta rating="4.7" hours="48 h" />,
    },
    {
      id: "sql",
      eyebrow: "Harbour College",
      title: "SQL for Data Science",
      description:
        "Query, filter and join tables to answer business questions.",
      href: "#sql",
      image: { src: scene("#9ad0c2", "#245a6b", "#fff4c2"), alt: "" },
      meta: <Meta rating="4.6" hours="14 h" />,
      badge: "New",
    },
    {
      id: "viz",
      eyebrow: "Kestrel University",
      title: "Data Visualization Fundamentals",
      description:
        "Choose the right chart and design it so people read it correctly.",
      href: "#viz",
      image: { src: scene("#c9b8f0", "#3d3a7a", "#ffd6a5"), alt: "" },
      meta: <Meta rating="4.7" hours="20 h" />,
    },
    {
      id: "ml",
      eyebrow: "Northfield Institute",
      title: "Machine Learning Specialization",
      description:
        "Supervised learning, neural networks and recommender systems.",
      href: "#ml",
      image: { src: scene("#b7d8a8", "#4b6b2e", "#fff0b3"), alt: "" },
      meta: <Meta rating="4.9" hours="60 h" />,
    },
    {
      id: "excel",
      eyebrow: "Southgate University",
      title: "Excel Skills for Business",
      description: "Formulas, charts and pivot tables for everyday analysis.",
      href: "#excel",
      image: { src: scene("#f5c6a5", "#8a4b2e", "#fff3c4"), alt: "" },
      meta: <Meta rating="4.8" hours="26 h" />,
    },
  ],
};

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "list");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="list" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar}>
    {body}
  </AppShell>
);

export default [
  {
    name: "List with filters",
    pageLevel: true,
    render: () => page(<ListTemplate {...DATA} />),
  },
  {
    name: "Cards",
    pageLevel: true,
    render: () => page(
      <ListTemplate
        {...DATA}
        title="Browse the catalog"
        description={undefined}
        view="cards"
      />
    ),
  },
  {
    name: "Selection mode",
    pageLevel: true,
    render: () => page(
      <ListTemplate
        {...DATA}
        title="Saved for later"
        description={undefined}
        defaultSelectedIds={["py", "sql"]}
      />
    ),
  },
  {
    name: "Loading",
    pageLevel: true,
    render: () => page(
      <ListTemplate
        {...DATA}
        title="Saved courses"
        description={undefined}
        state="loading"
      />
    ),
  },
  {
    name: "Empty",
    pageLevel: true,
    render: () => page(
      <ListTemplate
        {...DATA}
        title="Advanced courses"
        description={undefined}
        state="empty"
        emptyTitle="No advanced courses under 10 hours"
        emptyIllustration={emptyArt}
      />
    ),
  },
  {
    name: "Error",
    pageLevel: true,
    render: () => page(
      <ListTemplate
        {...DATA}
        title="Recommended for you"
        description={undefined}
        state="error"
        onRetry={() => {}}
      />
    ),
  },
] satisfies Example[];
