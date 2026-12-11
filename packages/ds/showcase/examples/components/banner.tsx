import { Banner, bannerOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const COPY = {
  info: {
    title: "Scheduled maintenance",
    body: "Courses are read-only on Sunday from 02:00 to 04:00 UTC.",
  },
  success: {
    title: "You're on the Pro plan",
    body: "Every course in the catalogue is now open to you.",
  },
  warning: {
    title: "Trial ends in 3 days",
    body: "Add a payment method to keep your progress and certificates.",
  },
  danger: {
    title: "Payment failed",
    body: "We couldn't renew your subscription. Update your card by 14 March.",
  },
  brand: { title: "Spring sale", body: "40% off annual plans until Sunday." },
} as const;
const ACTION = {
  info: "Status page",
  success: "Browse courses",
  warning: "Add payment",
  danger: "Update card",
  brand: "See plans",
} as const;

const noop = () => {};

export default [
  {
    name: "Tones",
    render: () => (
      <>
        {bannerOptions.tone.map((tone) => (
          <Banner
            key={tone}
            tone={tone}
            title={COPY[tone].title}
            action={{ label: ACTION[tone], onPress: noop }}
            onDismiss={noop}
          >
            {COPY[tone].body}
          </Banner>
        ))}
      </>
    ),
  },
  {
    name: "Message only",
    render: () => (
      <>
        <Banner tone="info">
          You're viewing this course as a guest. Sign in to save your progress.
        </Banner>
      </>
    ),
  },
] satisfies Example[];
