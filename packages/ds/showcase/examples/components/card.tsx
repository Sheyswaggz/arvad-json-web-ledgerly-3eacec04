import { StarIcon, ClockIcon } from "../../../src/icons/index.js";
import { useState } from "react";
import { Badge, Card, Grid, Image, cardOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const scene = (sky: string, hill: string, sun: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs><rect width="160" height="90" fill="url(#s)"/><circle cx="118" cy="30" r="13" fill="${sun}"/><path d="M0 70 Q40 40 80 62 T160 52 V90 H0z" fill="${hill}"/><path d="M0 80 Q50 60 100 78 T160 74 V90 H0z" fill="${hill}" opacity="0.7"/></svg>`,
  )}`;
const STEPS = [
  { id: "trigger", title: "When an invoice is overdue", text: "Checks every morning at 9:00." },
  { id: "wait", title: "Wait 3 days", text: "Skips weekends." },
  { id: "send", title: "Send a reminder", text: "Uses the polite reminder template." },
];

function Steps() {
  const [chosen, setChosen] = useState("wait");
  return (
    <Grid columns="3" gap="md">
      {STEPS.map((s) => (
        <Card key={s.id} onPress={() => setChosen(s.id)} isSelected={chosen === s.id} title={s.title} description={s.text} />
      ))}
    </Grid>
  );
}

const COURSES = [
  { provider: "Harbor Data School", title: "Machine Learning Specialization", text: "Build models in Python with NumPy and scikit-learn.", rating: "4.9", hours: "60 hours", img: scene("#7fb2e5", "#2e6b4f", "#f6c453"), badge: "Bestseller" },
  { provider: "Meridian Analytics Lab", title: "Data Analytics Professional Certificate", text: "Clean, analyse and visualise data with SQL and Tableau.", rating: "4.8", hours: "180 hours", img: scene("#f2a481", "#6b3e75", "#ffe08a"), badge: "New" },
  { provider: "Crestline Business School", title: "Business Foundations", text: "Marketing, accounting, operations and finance essentials.", rating: "4.7", hours: "90 hours", img: scene("#9ad0c2", "#245a6b", "#fff4c2"), badge: "Popular" },
];
const Meta = ({ rating, hours }: { rating: string; hours: string }) => (
  <>
    <StarIcon /> {rating} · <ClockIcon /> {hours}
  </>
);

export default [
  {
    name: "Media cards (linked)",
    render: () => (
      <Grid columns="3" gap="md">
        {COURSES.map((c) => (
          <Card
            key={c.title}
            href="#course"
            eyebrow={c.provider}
            title={c.title}
            description={c.text}
            media={<Image loading="eager" src={c.img} alt="" ratio="wide" corner="none" />}
            footer={<Meta rating={c.rating} hours={c.hours} />}
          />
        ))}
      </Grid>
    ),
  },
  {
    name: "Selected: one pressable card chosen",
    render: () => <Steps />,
  },
  {
    name: "States",
    render: () => (
      <Grid columns="4" gap="md">
        {(["", "hovered", "pressed", "focusVisible"] as const).map((s) => (
          <Card key={s} onPress={() => {}} data-ds-state={s || undefined} eyebrow="Guided project" title={s ? `${s}` : "rest"} description="Build a budget tracker in 2 hours." footer="Free" />
        ))}
      </Grid>
    ),
  },
  {
    name: "Static, split and appearance",
    render: () => (
      <div className="showcase-stack">
        {cardOptions.layout.map((l) => (
          <Card
            key={l}
            layout={l}
            eyebrow="Order #48213"
            title={l === "split" ? "Noise-cancelling headphones" : "Your order has shipped"}
            description="Arrives Thursday, March 12. Track the package from your orders page."
            media={l === "split" ? <Image loading="eager" src={COURSES[1].img} alt="Product photo" ratio="square" corner="none" /> : undefined}
            footer={<Badge kind="label" tone="success" emphasis="tonal">In transit</Badge>}
          />
        ))}
        {cardOptions.appearance.map((a) => (
          <Card key={a} appearance={a} headingLevel={4} title={`${a} card`} description="Complete 3 more lessons to earn your certificate." />
        ))}
      </div>
    ),
  },
  {
    name: "Loading: title kept, body lines until the content arrives",
    render: () => (
      <Grid columns="3" gap="md">
        <Card state="loading" media={<Image state="loading" alt="Course photo" ratio="wide" corner="none" />} eyebrow="Guided project" title="Build a budget tracker" />
        <Card state="loading" title="Your weekly summary" loadingLines={2} />
        <Card state="loading" loadingLabel="Loading course" />
      </Grid>
    ),
  },
] satisfies Example[];
