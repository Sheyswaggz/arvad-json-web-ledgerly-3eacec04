import { Checkbox } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "pressed", "focusVisible"] as const;

export default [
  {
    name: "Choices",
    render: () => (
      <div className="showcase-stack">
        <Checkbox defaultSelected>Email me when grades are posted</Checkbox>
        <Checkbox>Show subtitles by default</Checkbox>
        <Checkbox isIndeterminate>All modules (3 of 5 downloaded)</Checkbox>
        <Checkbox description="We'll send a summary every Monday at 9:00">Weekly progress digest</Checkbox>
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {[false, true].map((selected) => (
          <div key={String(selected)} className="showcase-row">
            {STATES.map((s) => (
              <Checkbox key={s} data-ds-state={s} defaultSelected={selected}>
                {s || "rest"}
              </Checkbox>
            ))}
            <Checkbox isDisabled defaultSelected={selected}>
              disabled
            </Checkbox>
          </div>
        ))}
        <Checkbox isInvalid isRequired errorMessage="Accept the honour code to submit your assignment.">
          I agree to the honour code
        </Checkbox>
      </div>
    ),
  },
] satisfies Example[];
