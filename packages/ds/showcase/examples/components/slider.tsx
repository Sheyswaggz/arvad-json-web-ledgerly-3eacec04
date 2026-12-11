import { Slider } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "focusVisible"] as const;

export default [
  {
    name: "Value and range",
    render: () => (
      <div className="showcase-stack">
        <Slider label="Daily learning goal" defaultValue={30} minValue={5} maxValue={120} step={5} formatOptions={{ style: "unit", unit: "minute", unitDisplay: "long" }} />
        <Slider label="Price range" defaultValue={[20, 120]} minValue={0} maxValue={300} step={10} formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} thumbLabels={["Minimum price", "Maximum price"]} />
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {STATES.map((s) => (
          <Slider key={s} data-ds-state={s} label={`Playback speed (${s || "rest"})`} defaultValue={1.25} minValue={0.5} maxValue={2} step={0.25} />
        ))}
        <Slider label="Playback speed (disabled)" defaultValue={1} minValue={0.5} maxValue={2} step={0.25} isDisabled />
      </div>
    ),
  },
] satisfies Example[];
