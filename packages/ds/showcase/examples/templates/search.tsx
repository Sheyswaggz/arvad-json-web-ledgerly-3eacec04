import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import {
  BookIcon,
  FileTextIcon,
  GraduationCapIcon,
  UserIcon,
} from "../../../src/icons/index.js";
import {
  SearchTemplate,
  type SearchTemplateProps,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const DATA: SearchTemplateProps = {
  title: "Search",
  searchLabel: "Search courses, articles and instructors",
  placeholder: "Try “python” or “project management”",
  recent: [
    { id: "r1", label: "python data analysis" },
    { id: "r2", label: "ux research methods" },
    { id: "r3", label: "excel pivot tables" },
  ],
  suggestions: [
    "Machine learning",
    "SQL",
    "Project management",
    "Graphic design",
    "Public speaking",
  ],
  related: ["Pandas", "NumPy", "Jupyter notebooks", "Data visualization"],
  browse: { label: "Browse all courses", href: "#catalog" },
  total: 214,
  groups: [
    {
      id: "courses",
      title: "Courses",
      moreHref: "#courses",
      results: [
        {
          id: "py",
          title: "Programming Foundations",
          description: "Westbrook University · Beginner · 32 hours",
          href: "#py",
          leading: <GraduationCapIcon />,
          meta: "4.8 ★",
          keywords: ["python"],
        },
        {
          id: "pda",
          title: "Python Data Analysis with Pandas",
          description: "Crestline Business School · Intermediate · 18 hours",
          href: "#pda",
          leading: <GraduationCapIcon />,
          meta: "4.7 ★",
          keywords: ["python", "data analysis"],
        },
        {
          id: "auto",
          title: "Automate Everyday Tasks with Python",
          description: "Harbor Data School · Beginner · 25 hours",
          href: "#auto",
          leading: <GraduationCapIcon />,
          meta: "4.8 ★",
          keywords: ["python"],
        },
      ],
    },
    {
      id: "articles",
      title: "Articles",
      moreHref: "#articles",
      results: [
        {
          id: "a1",
          title: "How long does it take to learn Python?",
          description: "Career guide · 6 min read",
          href: "#a1",
          leading: <FileTextIcon />,
          keywords: ["python"],
        },
        {
          id: "a2",
          title: "Python vs. R for data analysis",
          description: "Career guide · 9 min read",
          href: "#a2",
          leading: <BookIcon />,
          keywords: ["python", "data analysis"],
        },
      ],
    },
    {
      id: "people",
      title: "Instructors",
      results: [
        {
          id: "p1",
          title: "Charles Severance",
          description: "Clinical Professor, Westbrook University",
          href: "#p1",
          leading: <UserIcon />,
          keywords: ["python"],
        },
      ],
    },
  ],
};

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "search");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="search" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar}>
    {body}
  </AppShell>
);

export default [
  {
    name: "Results",
    pageLevel: true,
    render: () => page(<SearchTemplate {...DATA} defaultQuery="python" />),
  },
  {
    name: "Before typing",
    pageLevel: true,
    render: () => page(<SearchTemplate {...DATA} title="Find a course" />),
  },
  {
    name: "No results",
    pageLevel: true,
    render: () => page(
      <SearchTemplate
        {...DATA}
        title="Search the catalog"
        defaultQuery="quantum knitting"
      />
    ),
  },
  {
    name: "Command palette",
    pageLevel: true,
    render: () => page(
      <SearchTemplate
        {...DATA}
        title="Quick search"
        mode="palette"
        paletteFrame="inline"
      />
    ),
  },
  {
    name: "Loading",
    pageLevel: true,
    render: () => page(<SearchTemplate {...DATA} defaultQuery="python" state="loading" />),
  },
] satisfies Example[];
