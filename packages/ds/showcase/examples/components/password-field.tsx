import { PasswordField } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "focusVisible"] as const;

export default [
  {
    name: "Sign in",
    render: () => (
      <div className="showcase-stack">
        <PasswordField label="Password" isRequired defaultValue="correct-horse-battery" />
        <PasswordField label="New password" autoComplete="new-password" description="At least 12 characters, with a number or symbol" />
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {STATES.map((s) => (
          <PasswordField key={s} data-ds-state={s} label="Password" description={s || "rest"} />
        ))}
        <PasswordField label="Password" defaultValue="short" isInvalid errorMessage="Use 12 characters or more." />
        <PasswordField label="Password" defaultValue="locked-account" isDisabled />
      </div>
    ),
  },
] satisfies Example[];
