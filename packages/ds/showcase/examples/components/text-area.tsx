import { Heading, TextArea } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "focusVisible"] as const;

export default [
  {
    name: "Count",
    render: () => (
      <div className="showcase-stack">
        <TextArea
          label="Your review"
          description="What should future learners know about this course?"
          placeholder="The weekly projects made the statistics stick…"
          maxLength={500}
          showCount
          defaultValue="Clear lectures and practical labs. The capstone took longer than the estimate."
        />
      </div>
    ),
  },
  {
    // The heading above names the note, so the field's label is read by screen readers only.
    name: "Label read by screen readers only",
    render: () => (
      <div className="showcase-stack">
        <Heading level={4} role="title.sm">
          Internal note
        </Heading>
        <TextArea label="Internal note" labelHidden placeholder="Only your team sees this note" rows={3} />
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {STATES.map((s) => (
          <TextArea key={s} data-ds-state={s} rows={2} label="Question for the instructor" placeholder="Ask about this week's lesson" description={s || "rest"} />
        ))}
        <TextArea rows={2} label="Cover note" isRequired isInvalid errorMessage="Write at least 50 characters about why you are applying." defaultValue="I'd like the scholarship." />
        <TextArea rows={2} label="Team notes" isDisabled defaultValue="Locked after the assignment deadline." />
      </div>
    ),
  },
] satisfies Example[];
