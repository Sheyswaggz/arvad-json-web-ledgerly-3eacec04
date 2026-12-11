import { Link, Text, linkOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "pressed", "focusVisible"] as const;

export default [
  {
    name: "Standalone",
    render: () => (
      <div className="showcase-row">
        {linkOptions.decoration.map((d) => (
          <Link key={d} decoration={d} href="#syllabus">
            View the syllabus
          </Link>
        ))}
        <Link href="https://example.org/terms" isExternal>
          Terms of use
        </Link>
      </div>
    ),
  },
  {
    name: "Inline",
    render: () => (
      <p>
        Finish every graded quiz to earn your certificate. Read the{" "}
        <Link context="inline" href="#policy">
          grading policy
        </Link>{" "}
        before your first deadline.
      </p>
    ),
  },
  {
    // A link takes the size of the text it sits in, standalone or inline.
    name: "Inside smaller text",
    render: () => (
      <div className="showcase-stack">
        <Text as="p" role="body.sm" tone="secondary" data-link-host="">
          Recording, 42 minutes · <Link href="#recording">Open link</Link>
        </Text>
        <Text as="p" role="body.sm" data-link-host="">
          Download the calendar file or{" "}
          <Link context="inline" href="#calendar">
            add it to your calendar
          </Link>
          .
        </Text>
        <Text as="p" role="body.md" data-link-host="">
          <Link href="#all">View all recordings</Link>
        </Text>
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-row">
        {STATES.map((s) => (
          <Link key={s} href="#all" data-ds-state={s}>
            {s || "rest"}
          </Link>
        ))}
        <Link isDisabled>disabled</Link>
      </div>
    ),
  },
] satisfies Example[];
