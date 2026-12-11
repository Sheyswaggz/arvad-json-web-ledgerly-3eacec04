import { SearchField } from "../../../src/index.js";
import type { Example } from "../../types.js";

const STATES = ["", "hovered", "focusVisible"] as const;

export default [
  {
    name: "Query",
    render: () => (
      <div className="showcase-stack">
        <SearchField label="Search courses" placeholder="Search 7,000 courses and certificates" />
        <SearchField label="Search courses" defaultValue="machine learning" description="Press Escape to clear" />
      </div>
    ),
  },
  {
    name: "States",
    render: () => (
      <div className="showcase-stack">
        {STATES.map((s) => (
          <SearchField key={s} data-ds-state={s} label="Search help articles" placeholder="Refunds, certificates, deadlines" description={s || "rest"} />
        ))}
        <SearchField label="Search orders" defaultValue="#A-1042" isInvalid errorMessage="Order numbers start with a letter and 5 digits, like B-10423." />
        <SearchField label="Search the catalogue" isDisabled placeholder="Search is unavailable offline" />
      </div>
    ),
  },
] satisfies Example[];
