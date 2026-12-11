import { Heading, headingOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Roles at one level",
    render: () => (
      <div className="showcase-stack">
        {headingOptions.role.map((r) => (
          <Heading key={r} level={3} role={r}>
            {`Introduction to Statistics (${r})`}
          </Heading>
        ))}
      </div>
    ),
  },
  {
    name: "Tones",
    render: () => (
      <div className="showcase-stack">
        {headingOptions.tone.map((t) => (
          <Heading key={t} level={4} role="title.lg" tone={t}>
            {`Spring sale: 40% off annual plans (${t})`}
          </Heading>
        ))}
      </div>
    ),
  },
] satisfies Example[];
