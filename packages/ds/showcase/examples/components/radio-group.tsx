import { Radio, RadioGroup } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "pressed", "focusVisible"] as const;

export default [
  {
    name: "Plans",
    render: () => (
      <div className="showcase-stack">
        <RadioGroup label="Billing plan" defaultValue="annual" description="You can switch plans at any time" isRequired>
          <Radio value="monthly" detail="$59 per month">
            Monthly
          </Radio>
          <Radio value="annual" detail="$399 per year, save 44%">
            Annual
          </Radio>
          <Radio value="team" detail="From 5 seats, billed annually" isDisabled>
            Team
          </Radio>
        </RadioGroup>
        <RadioGroup label="Video quality" orientation="horizontal" defaultValue="auto">
          <Radio value="auto">Auto</Radio>
          <Radio value="720">720p</Radio>
          <Radio value="1080">1080p</Radio>
        </RadioGroup>
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        <RadioGroup label="States, unselected" orientation="horizontal">
          {STATES.map((s) => (
            <Radio key={s} value={s || "rest"} data-ds-state={s}>
              {s || "rest"}
            </Radio>
          ))}
        </RadioGroup>
        <RadioGroup label="States, selected" orientation="horizontal" value="all">
          {STATES.map((s) => (
            <Radio key={s} value="all" data-ds-state={s}>
              {s || "rest"}
            </Radio>
          ))}
        </RadioGroup>
        <RadioGroup label="Delivery speed" isRequired isInvalid errorMessage="Choose a delivery speed to continue.">
          <Radio value="standard">Standard, 5 to 7 days</Radio>
          <Radio value="express">Express, 2 days</Radio>
        </RadioGroup>
        <RadioGroup label="Exam language" isDisabled defaultValue="en">
          <Radio value="en">English</Radio>
          <Radio value="es">Spanish</Radio>
        </RadioGroup>
      </div>
    ),
  },
] satisfies Example[];
