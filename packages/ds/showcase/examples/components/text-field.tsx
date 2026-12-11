import { MailIcon, UserIcon } from "../../../src/icons/index.js";
import { TextField, fieldOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "focusVisible"] as const;

export default [
  {
    name: "Appearance",
    render: () => (
      <div className="showcase-stack">
        {fieldOptions.appearance.map((appearance) => (
          <TextField key={appearance} appearance={appearance} label="Full name" defaultValue="Amara Okafor" description={`The ${appearance} field, as it appears on your certificate`} />
        ))}
        <TextField label="Email address" type="email" autoComplete="email" placeholder="you@example.com" isRequired leadingIcon={<MailIcon />} />
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {STATES.map((s) => (
          <TextField key={s} data-ds-state={s} label="Display name" placeholder="How classmates see you" description={s || "rest"} />
        ))}
        <TextField label="Coupon code" defaultValue="SPRING-25" isInvalid errorMessage="This code expired on 31 March. Try another code." />
        <TextField label="Username" defaultValue="amara.okafor" isDisabled leadingIcon={<UserIcon />} />
      </div>
    ),
  },
  {
    name: "Necessity",
    render: () => (
      <div className="showcase-stack">
        <TextField label="Company" necessityIndicator="label" placeholder="Where you work" />
        <TextField label="Job title" necessityIndicator="label" isRequired placeholder="Learning designer" />
      </div>
    ),
  },
] satisfies Example[];
