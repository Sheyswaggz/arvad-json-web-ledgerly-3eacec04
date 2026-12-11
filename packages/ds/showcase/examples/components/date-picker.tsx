import { parseDate } from "@internationalized/date";
import { DatePicker } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "focusVisible"] as const;

export default [
  {
    name: "Dates",
    render: () => (
      <div className="showcase-stack">
        <DatePicker label="Course start date" defaultValue={parseDate("2027-01-12")} description="Your first lesson unlocks at 9:00 on this day" />
        <DatePicker label="Project deadline" isRequired />
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {STATES.map((s) => (
          <DatePicker key={s} data-ds-state={s} label="Exam date" description={s || "rest"} />
        ))}
        <DatePicker label="Exam date" defaultValue={parseDate("2025-03-01")} isInvalid errorMessage="Choose a date after today." />
        <DatePicker label="Enrolment date" defaultValue={parseDate("2026-09-01")} isDisabled />
      </div>
    ),
  },
] satisfies Example[];
