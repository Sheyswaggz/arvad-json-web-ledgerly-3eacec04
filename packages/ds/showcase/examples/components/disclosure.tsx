import { Disclosure, disclosureOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Appearances",
    render: () => (
      <div className="showcase-stack">
        {disclosureOptions.appearance.map((a) => (
          <Disclosure key={a} appearance={a} title="What's included in the certificate?" defaultExpanded>
            Eight courses, graded assignments, a capstone project and a shareable certificate you can add to LinkedIn.
          </Disclosure>
        ))}
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {(["", "hovered", "pressed", "focusVisible"] as const).map((s) => (
          <Disclosure key={s} data-ds-state={s || undefined} title={`Shipping and returns (${s || "rest"})`}>
            Free returns within 30 days.
          </Disclosure>
        ))}
        <Disclosure isDisabled title="Financial aid (disabled)">
          Applications open in June.
        </Disclosure>
      </div>
    ),
  },
] satisfies Example[];
