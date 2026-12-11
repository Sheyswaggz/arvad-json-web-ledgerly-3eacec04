import { ArrowRightIcon, PlusIcon } from "../../../src/icons/index.js";
import { Button, LinkButton, buttonOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "pressed", "focusVisible"] as const;
/** The system's second emphasis beside the filled one (outlined, tonal or text, as the definition allows). */
const SECONDARY = buttonOptions.emphasis.find((e) => e !== "filled") ?? buttonOptions.emphasis[0];

export default [
  {
    name: "Emphases",
    render: () => (
      <div className="showcase-row">
        {buttonOptions.emphasis.map((e) => (
          <Button key={e} emphasis={e}>
            {e}
          </Button>
        ))}
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-row">
        {STATES.map((s) => (
          <Button key={s} data-ds-state={s}>
            {s || "rest"}
          </Button>
        ))}
        <Button isDisabled>disabled</Button>
        <Button isPending>pending</Button>
      </div>
    ),
  },
  {
    name: "Icons and sizes",
    // One size per row: controls side by side share a height.
    render: () => (
      <div className="showcase-stack">
        <div className="showcase-row">
          <Button size="sm" leadingIcon={<PlusIcon />}>
            Add to list
          </Button>
          <Button size="sm" emphasis={SECONDARY}>
            Save draft
          </Button>
        </div>
        <div className="showcase-row">
          <Button size="md" trailingIcon={<ArrowRightIcon />}>
            Continue
          </Button>
          <Button size="md" emphasis={SECONDARY}>
            Back
          </Button>
        </div>
        <div className="showcase-row">
          <Button size="lg">Start course</Button>
          <Button size="lg" emphasis={SECONDARY}>
            Preview
          </Button>
        </div>
      </div>
    ),
  },
  {
    name: "Link buttons",
    render: () => (
      <div className="showcase-row">
        {buttonOptions.emphasis.map((e) => (
          <LinkButton key={e} emphasis={e} href="#pricing" trailingIcon={<ArrowRightIcon />}>
            See plans
          </LinkButton>
        ))}
        {STATES.filter(Boolean).map((s) => (
          <LinkButton key={s} href="#course" data-ds-state={s}>
            {s}
          </LinkButton>
        ))}
        <LinkButton href="#course" isDisabled>
          disabled
        </LinkButton>
      </div>
    ),
  },
  {
    name: "Sizes of each emphasis",
    // One size per row; down a column the same button gets smaller, never wider.
    render: () => (
      <div className="showcase-stack">
        {buttonOptions.size.map((size) => (
          <div key={size} className="showcase-row">
            {buttonOptions.emphasis.map((emphasis) => (
              <Button key={emphasis} size={size} emphasis={emphasis}>
                Save draft
              </Button>
            ))}
          </div>
        ))}
      </div>
    ),
  },
] satisfies Example[];
