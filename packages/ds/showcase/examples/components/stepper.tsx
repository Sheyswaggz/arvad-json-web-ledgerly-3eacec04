import { Stepper, stepperOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const CHECKOUT = [{ label: "Cart" }, { label: "Shipping" }, { label: "Payment" }, { label: "Review" }];
const ONBOARDING = [
  { label: "Create account", description: "Email and password" },
  { label: "Choose a goal", description: "Career, degree or skill" },
  { label: "Pick a course", description: "We'll recommend three" },
  { label: "Start learning", description: "Your first lesson takes 10 minutes" },
];

export default [
  {
    name: "Horizontal: start, middle, finished",
    render: () => (
      <>
        {[0, 2, CHECKOUT.length].map((current) => (
          <Stepper key={current} aria-label="Checkout progress" steps={CHECKOUT} current={current} />
        ))}
      </>
    ),
  },
  {
    name: "Orientations with descriptions",
    render: () => (
      <div className="showcase-row">
        {stepperOptions.orientation.map((o) => (
          <div key={o} className="showcase-stack">
            <Stepper aria-label="Getting started" orientation={o} steps={ONBOARDING} current={1} />
          </div>
        ))}
      </div>
    ),
  },
] satisfies Example[];
