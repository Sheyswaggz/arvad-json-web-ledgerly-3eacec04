import { Calendar } from "../../../src/index.js";
import type { Example } from "../../types.js";

import { parseDate } from "@internationalized/date";

export default [
  {
    name: "Pick a date",
    render: () => (
      <div className="showcase-row">
        <Calendar
          aria-label="Live session date"
          defaultValue={parseDate("2026-11-18")}
          defaultFocusedValue={parseDate("2026-11-18")}
          isDateUnavailable={(date) => date.day === 11 || date.day === 25}
        />
        <Calendar aria-label="Exam date" defaultFocusedValue={parseDate("2026-12-01")} minValue={parseDate("2026-12-07")} />
      </div>
    ),
  },
] satisfies Example[];
