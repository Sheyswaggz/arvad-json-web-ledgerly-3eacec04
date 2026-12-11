import { parseDate } from "@internationalized/date";
import { DateRangePicker } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  { name: "Report period", render: () => <DateRangePicker label="Report period" defaultValue={{ start: parseDate("2026-03-02"), end: parseDate("2026-03-08") }} /> },
  {
    name: "Empty, required, with a limit",
    render: () => (
      <DateRangePicker label="Stay" isRequired description="Up to 14 nights" minValue={parseDate("2026-03-01")} maxValue={parseDate("2026-12-31")} />
    ),
  },
] satisfies Example[];
