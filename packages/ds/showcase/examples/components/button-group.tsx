import { Button, ButtonGroup, buttonGroupOptions, buttonOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const secondary = buttonOptions.emphasis.find((e) => e !== "filled" && e !== "danger") ?? "filled";

export default [
  {
    name: "Alignment",
    render: () => (
      <div className="showcase-stack">
        {buttonGroupOptions.align.map((align) => (
          <ButtonGroup key={align} align={align} label="Checkout actions">
            <Button emphasis={secondary}>Back to cart</Button>
            <Button>Place order</Button>
          </ButtonGroup>
        ))}
      </div>
    ),
  },
  {
    name: "Vertical",
    render: () => (
      <div className="showcase-stack">
        <ButtonGroup orientation="vertical" label="Enrolment options">
          <Button>Enrol for free</Button>
          <Button emphasis={secondary}>Audit the course</Button>
        </ButtonGroup>
      </div>
    ),
  },
] satisfies Example[];
