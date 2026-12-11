import type { ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import {
  AwardIcon,
  BookIcon,
  CheckIcon,
  PlusIcon,
  StarIcon,
} from "../../../src/icons/index.js";
import {
  DashboardTemplate,
  type DashboardTemplateProps,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const scene = (sky: string, hill: string, sun: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><rect width="160" height="90" fill="${sky}"/><circle cx="118" cy="30" r="13" fill="${sun}"/><path d="M0 70 Q40 40 80 62 T160 52 V90 H0z" fill="${hill}"/></svg>`,
  )}`;

const DATA: DashboardTemplateProps = {
  title: "Welcome back, Amara",
  description: "You're 3 lessons away from this week's goal.",
  actions: [
    { label: "Browse courses", icon: <PlusIcon /> },
    { label: "View goals" },
  ],
  statsLabel: "This week",
  stats: [
    {
      id: "hours",
      label: "Learning time",
      value: "6.5 h",
      delta: { value: "1.2 h", direction: "up", comparison: "vs last week" },
    },
    {
      id: "lessons",
      label: "Lessons completed",
      value: "14",
      delta: { value: "3", direction: "up", comparison: "vs last week" },
    },
    {
      id: "streak",
      label: "Current streak",
      value: "9 days",
      description: "Your best is 21 days",
    },
    {
      id: "score",
      label: "Average quiz score",
      value: "87%",
      delta: { value: "2 pts", direction: "down", comparison: "vs last week" },
    },
  ],
  cardsTitle: "Continue learning",
  cardsHref: "#learning",
  cards: [
    {
      id: "ml",
      eyebrow: "Course 2 of 3",
      title: "Supervised Machine Learning",
      description: "Next: Regularization to reduce overfitting",
      href: "#ml",
      image: { src: scene("#7fb2e5", "#2e6b4f", "#f6c453"), alt: "" },
      progress: 64,
      progressLabel: "Progress",
    },
    {
      id: "sql",
      eyebrow: "Professional certificate",
      title: "SQL for Data Analysis",
      description: "Next: Joining tables with INNER and LEFT JOIN",
      href: "#sql",
      image: { src: scene("#f2a481", "#6b3e75", "#ffe08a"), alt: "" },
      progress: 22,
      progressLabel: "Progress",
    },
    {
      id: "ux",
      eyebrow: "Guided project",
      title: "Prototype a Mobile App in Figma",
      description: "Next: Linking frames into a clickable flow",
      href: "#ux",
      image: { src: scene("#9ad0c2", "#245a6b", "#fff4c2"), alt: "" },
      progress: 88,
      progressLabel: "Progress",
    },
    {
      id: "finance",
      eyebrow: "Course",
      title: "Personal Finance Essentials",
      description: "Next: Building an emergency fund",
      href: "#finance",
      image: { src: scene("#c9b8f0", "#3d3a7a", "#ffd6a5"), alt: "" },
      progress: 5,
      progressLabel: "Progress",
    },
  ],
  activityTitle: "Recent activity",
  activityHref: "#activity",
  activity: [
    {
      id: "a1",
      title: "Passed Quiz: Gradient descent",
      time: "Today, 9:42 AM",
      tone: "success",
      icon: <CheckIcon />,
    },
    {
      id: "a2",
      title: "Earned the 7-day streak badge",
      time: "Yesterday",
      tone: "primary",
      icon: <AwardIcon />,
    },
    {
      id: "a3",
      title: "Started SQL for Data Analysis",
      time: "Mon, Mar 9",
      icon: <BookIcon />,
    },
    {
      id: "a4",
      title: "Rated Prototype a Mobile App 5 stars",
      time: "Sun, Mar 8",
      icon: <StarIcon />,
    },
  ],
};

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "dashboard");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="dashboard" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar}>
    {body}
  </AppShell>
);

export default [
  {
    name: "Signed-in home",
    pageLevel: true,
    render: () => page(<DashboardTemplate {...DATA} />),
  },
  {
    name: "Loading",
    pageLevel: true,
    render: () => page(
      <DashboardTemplate
        {...DATA}
        title="Your dashboard"
        description={undefined}
        state="loading"
      />
    ),
  },
] satisfies Example[];
