import { Meter, meterOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Tones and sizes",
    render: () => (
      <div className="showcase-stack">
        {meterOptions.tone.map((t, i) => (
          <Meter
            key={t}
            tone={t}
            label={["Storage used", "Quiz score", "Seats filled", "Monthly API quota"][i % 4]}
            value={[42, 91, 84, 98][i % 4]}
          />
        ))}
        {meterOptions.size.map((s) => (
          <Meter key={s} size={s} label={`Cart weight (${s})`} value={7.5} maxValue={10} formatOptions={{ style: "unit", unit: "kilogram" }} />
        ))}
      </div>
    ),
  },
  {
    name: "Loading",
    render: () => (
      <div className="showcase-stack">
        <Meter label="Storage used" state="loading" loadingLabel="Loading storage used" />
        {meterOptions.size.map((s) => (
          <Meter key={s} size={s} label={`Monthly API quota (${s})`} state="loading" />
        ))}
      </div>
    ),
  },
] satisfies Example[];
