import { Switch, switchOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "pressed", "focusVisible"] as const;

export default [
  {
    name: "Layouts",
    render: () => (
      <div className="showcase-stack">
        {switchOptions.layout.map((layout) => (
          <Switch key={layout} layout={layout} defaultSelected>
            Autoplay the next lecture
          </Switch>
        ))}
        <Switch layout="trailing" description="Get a reminder 24 hours before each deadline">
          Deadline reminders
        </Switch>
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
              <Switch key={s} data-ds-state={s} defaultSelected={selected}>
                {s || "rest"}
              </Switch>
            ))}
            <Switch isDisabled defaultSelected={selected}>
              disabled
            </Switch>
          </div>
        ))}
      </div>
    ),
  },
] satisfies Example[];
