import { Text, textOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Roles",
    render: () => (
      <div className="showcase-stack">
        {textOptions.role.map((r) => (
          <Text key={r} as="div" role={r} truncate="line">
            {r === "code" ? "pandas.read_csv(path)" : `${r} · Machine Learning Specialization`}
          </Text>
        ))}
      </div>
    ),
  },
  {
    name: "Tones",
    render: () => (
      <div className="showcase-row">
        {textOptions.tone.map((t) => (
          <Text key={t} tone={t} role="label.lg">
            {t}
          </Text>
        ))}
      </div>
    ),
  },
  {
    name: "Paragraph, truncation and alignment",
    render: () => (
      <div className="showcase-stack">
        <Text as="p" role="body.lg">
          Build job-ready skills in data analytics with 8 courses taught by industry experts. No degree or experience required.
        </Text>
        <Text as="p" role="body.sm" tone="secondary" truncate="line">
          Includes a shareable certificate, graded assignments, a capstone project and lifetime access to course videos.
        </Text>
        {textOptions.align.map((a) => (
          <Text key={a} as="p" role="caption" tone="secondary" align={a}>
            {`Updated 3 days ago (${a})`}
          </Text>
        ))}
      </div>
    ),
  },
] satisfies Example[];
