import { useEffect, useState, type ReactNode } from "react";
import { config } from "../../../src/compositions/config.js";
import { AppShell } from "../../../src/compositions/app-shell/AppShell.js";
import { BookmarkIcon } from "../../../src/icons/index.js";
import {
  DetailActionBar,
  DetailTemplate,
  PropertySelect,
  PropertyTags,
  Text,
  type DetailTemplateProps,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const hero = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><rect width="160" height="90" fill="#7fb2e5"/><circle cx="118" cy="30" r="13" fill="#f6c453"/><path d="M0 70 Q40 40 80 62 T160 52 V90 H0z" fill="#2e6b4f"/><path d="M0 80 Q50 60 100 78 T160 74 V90 H0z" fill="#245a3f"/></svg>`,
)}`;

const PANEL = {
  price: "$49 / month",
  priceNote: "7-day free trial · cancel anytime",
  primary: { label: "Enroll for free" },
  secondary: { label: "Save", icon: <BookmarkIcon /> },
};

const DATA: DetailTemplateProps = {
  breadcrumbs: [
    { label: "Browse", href: "#browse" },
    { label: "Data science", href: "#data-science" },
    { label: "Machine Learning Specialization" },
  ],
  eyebrow: "Northfield Institute · Harbor Data School",
  title: "Machine Learning Specialization",
  summary:
    "Build machine learning models in Python and learn the practical advice that makes them work in the real world.",
  rating: "4.9",
  reviewCount: 32418,
  badges: [{ label: "Bestseller", tone: "primary" }, { label: "Beginner" }],
  image: { src: hero, alt: "" },
  sections: [
    {
      id: "learn",
      title: "What you'll learn",
      content: (
        <Text as="p">
          Build and train supervised models for prediction and binary
          classification, neural networks with TensorFlow, and recommender
          systems with collaborative filtering.
        </Text>
      ),
    },
    {
      id: "skills",
      title: "Skills you'll gain",
      content: (
        <Text as="p">
          Logistic regression, decision trees, gradient descent, regularization,
          anomaly detection and reinforcement learning.
        </Text>
      ),
    },
  ],
  syllabus: {
    title: "Syllabus",
    items: [
      {
        id: "m1",
        title: "Supervised Machine Learning: Regression and Classification",
        content: (
          <Text as="p">
            3 weeks · 33 videos · 7 readings · 3 graded quizzes and labs
          </Text>
        ),
      },
      {
        id: "m2",
        title: "Advanced Learning Algorithms",
        content: (
          <Text as="p">
            4 weeks · 63 videos · 11 readings · neural networks and decision
            trees
          </Text>
        ),
      },
      {
        id: "m3",
        title: "Unsupervised Learning, Recommenders, Reinforcement Learning",
        content: (
          <Text as="p">
            3 weeks · 51 videos · clustering, anomaly detection and recommenders
          </Text>
        ),
      },
    ],
  },
  panel: {
    ...PANEL,
    facts: [
      { label: "Level", value: "Beginner" },
      { label: "Duration", value: "2 months at 10 h/week" },
      { label: "Language", value: "English" },
      { label: "Certificate", value: "Shareable" },
    ],
  },
};

const shellPath = (() => {
  const d = (config.navigation.destinations as readonly { id: string; template: string }[]).find((x) => x.template === "detail");
  return `/${(d ?? config.navigation.destinations[0]).id}`;
})();
const page = (body: ReactNode, actionBar?: ReactNode) => (
  <AppShell template="detail" currentPath={shellPath} user={{ name: "Amara Okafor" }} counts={{ notifications: 3, cart: 1 }} actionBar={actionBar} actionBarHideFrom="expanded">
    {body}
  </AppShell>
);

// A work record: no media or summary, its properties edited in place in the side panel.
const STATUSES = [
  { id: "open", label: "Open" },
  { id: "pending", label: "Pending" },
  { id: "closed", label: "Closed" },
];
const RECORD = (title: string, status: string, tags = true): DetailTemplateProps => ({
  breadcrumbs: [
    { label: "Tickets", href: "#tickets" },
    { label: title },
  ],
  title,
  sections: [
    {
      id: "conversation",
      title: "Conversation",
      content: (
        <Text as="p">
          Hannah Whitfield wrote on 14 March: the invoice for February lists the delivery twice, once on the
          8th and again on the 9th. Priya Raman replied with a corrected invoice the same afternoon.
        </Text>
      ),
    },
    {
      id: "history",
      title: "Earlier tickets",
      content: <Text as="p">Two earlier tickets from this requester, both solved within a day.</Text>,
    },
  ],
  panel: {
    facts: [
      { label: "Status", value: <PropertySelect options={STATUSES} defaultValue={status} /> },
      { label: "Requester", value: "Hannah Whitfield" },
      { label: "Channel", value: "Email" },
      tags
        ? { label: "Tags", value: <PropertyTags values={["Billing", "Invoice"]} onRemove={() => {}} onAdd={() => {}} /> }
        : { label: "Received", value: "14 March, 09:12" },
    ],
  },
});

/**
 * A record page loading, then the record lands. `?title=` sets the record's title; `?known=1` passes it while
 * loading (from the list row the person pressed), otherwise the page opens with no title (a cold load).
 */
function ColdLoad() {
  const params = typeof location === "undefined" ? null : new URLSearchParams(location.search);
  const title = params?.get("title") ?? "Invoice lists a delivery twice";
  const known = params?.get("known") === "1";
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 1500);
    return () => clearTimeout(timer);
  }, []);
  return page(<DetailTemplate {...RECORD(ready || known ? title : "", "open", false)} state={ready ? "ready" : "loading"} />);
}

export default [
  {
    name: "Course page",
    pageLevel: true,
    render: () => page(<DetailTemplate {...DATA} />),
  },
  {
    name: "Tabbed sections with action bar",
    pageLevel: true,
    render: () => page(
        <DetailTemplate
          {...DATA}
          title="Programming Foundations"
          eyebrow="Westbrook University"
          breadcrumbs={[
            { label: "Browse", href: "#browse" },
            { label: "Programming", href: "#programming" },
            { label: "Programming Foundations" },
          ]}
          sectionsAs="tabs"
          syllabus={undefined}
          actionBar
          badges={[{ label: "New", tone: "success" }]}
        />,
        <DetailActionBar price={PANEL.price} priceNote={PANEL.priceNote} primary={PANEL.primary} />,
    ),
  },
  {
    // 100 characters: below the expanded breakpoint the title takes title.lg.
    name: "Long title",
    pageLevel: true,
    render: () => page(<DetailTemplate {...DATA} title="Data Analysis for Small Businesses: Forecasting Sales, Stock and Staffing with Spreadsheets and SQL." />),
  },
  {
    name: "Short title",
    pageLevel: true,
    render: () => page(<DetailTemplate {...DATA} title="Beginner Bookkeeping" />),
  },
  {
    // 60 characters: at LONG_TITLE, so it keeps headline.lg at every width.
    name: "Sixty-character title",
    pageLevel: true,
    render: () => page(<DetailTemplate {...DATA} title="Bookkeeping for Small Cafés: Stock, Wages, Tax and Suppliers" />),
  },
  {
    name: "Loading",
    pageLevel: true,
    render: () => page(
        <DetailTemplate
          {...DATA}
          title=""
          state="loading"
          actionBar
        />,
        <DetailActionBar price="" priceNote="" primary={PANEL.primary} state="loading" />,
    ),
  },
  {
    name: "Loading a long title",
    pageLevel: true,
    render: () => page(
        <DetailTemplate
          {...DATA}
          title=""
          state="loading"
          loadingTitleLength="long"
          actionBar
        />,
        <DetailActionBar price="" priceNote="" primary={PANEL.primary} state="loading" />,
    ),
  },
  {
    name: "Loading a short title",
    pageLevel: true,
    render: () => page(
        <DetailTemplate
          {...DATA}
          title=""
          state="loading"
          loadingTitleLength="short"
          actionBar
        />,
        <DetailActionBar price="" priceNote="" primary={PANEL.primary} state="loading" />,
    ),
  },
  {
    // A closed record has no main action: the panel holds only its properties, with no button repeating the breadcrumb.
    name: "Closed record: properties only",
    pageLevel: true,
    render: () => page(<DetailTemplate {...RECORD("Invoice lists a delivery twice", "closed")} />),
  },
  {
    name: "Cold load, then the record",
    pageLevel: true,
    render: () => <ColdLoad />,
  },
] satisfies Example[];
