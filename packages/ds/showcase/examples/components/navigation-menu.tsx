import { NavigationMenu, type NavigationEntry } from "../../../src/index.js";
import type { Example } from "../../types.js";

const ITEMS: NavigationEntry[] = [
  {
    id: "explore",
    label: "Explore",
    groups: [
      {
        title: "Subjects",
        links: [
          { label: "Data science", href: "#data-science", description: "Python, SQL, statistics" },
          { label: "Business", href: "#business", description: "Leadership, marketing, finance" },
          { label: "Computer science", href: "#cs", description: "Algorithms, cloud, security" },
        ],
      },
      {
        title: "Programmes",
        links: [
          { label: "Professional certificates", href: "#certificates" },
          { label: "Online degrees", href: "#degrees" },
          { label: "Guided projects", href: "#projects" },
        ],
      },
      {
        title: "Free to start",
        links: [
          { label: "Free courses", href: "#free" },
          { label: "Career quiz", href: "#quiz", description: "Find a role that fits you" },
        ],
      },
    ],
  },
  {
    id: "business",
    label: "For business",
    groups: [{ title: "Teams", links: [{ label: "Plans for teams", href: "#teams" }] }],
  },
  { id: "degrees", label: "Degrees", href: "#degrees" },
];

export default [
  {
    name: "Open panel",
    render: () => <NavigationMenu frame="inline" items={ITEMS} defaultExpandedId="explore" dsStates={{ degrees: "hovered" }} />,
  },
  {
    name: "Closed",
    render: () => <NavigationMenu items={ITEMS} label="Main (closed example)" dsStates={{ business: "focusVisible" }} />,
  },
] satisfies Example[];
