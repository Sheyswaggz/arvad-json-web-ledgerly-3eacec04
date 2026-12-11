import { CodeField, codeFieldOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Verification",
    render: () => (
      <div className="showcase-stack">
        {codeFieldOptions.appearance.map((a) => (
          <CodeField key={a} appearance={a} label="Verification code" description="We sent a 6-digit code to a•••@example.com" defaultValue="4821" />
        ))}
        <CodeField label="Gift card PIN" length={4} characters="alphanumeric" />
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        <CodeField data-ds-state="hovered" label="Verification code" description="hovered" />
        <CodeField data-ds-state="focusVisible" label="Verification code" defaultValue="48" description="focusVisible" />
        <CodeField label="Verification code" defaultValue="482193" isInvalid errorMessage="That code has expired. Request a new code." />
        <CodeField label="Verification code" defaultValue="482193" isDisabled />
      </div>
    ),
  },
] satisfies Example[];
