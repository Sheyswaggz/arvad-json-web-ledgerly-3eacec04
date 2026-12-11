import { NumberField } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "focusVisible"] as const;

export default [
  {
    name: "Formats",
    render: () => (
      <div className="showcase-stack">
        <NumberField label="Seats for your team" defaultValue={12} minValue={1} maxValue={500} description="Billed per seat each month" />
        <NumberField label="Monthly budget" defaultValue={49} minValue={0} formatOptions={{ style: "currency", currency: "USD" }} />
        <NumberField label="Study time per week" defaultValue={6} minValue={1} maxValue={40} formatOptions={{ style: "unit", unit: "hour", unitDisplay: "long" }} />
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {STATES.map((s) => (
          <NumberField key={s} data-ds-state={s} label="Quantity" defaultValue={1} minValue={1} description={s || "rest"} />
        ))}
        <NumberField label="Seats" defaultValue={0} isInvalid errorMessage="Add at least 1 seat to continue." />
        <NumberField label="Seats" defaultValue={25} isDisabled description="Your plan includes 25 seats" />
      </div>
    ),
  },
] satisfies Example[];
