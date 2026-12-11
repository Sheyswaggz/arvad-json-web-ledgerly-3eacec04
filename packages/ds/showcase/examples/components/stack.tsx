import { Card, Stack, Text, stackOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const Cell = ({ children }: { children: string }) => <Card headingLevel={4} title={children} />;

export default [
  {
    name: "Gaps (column and row)",
    render: () => (
      <Stack direction="row" gap="lg" align="start" wrap="wrap">
        {stackOptions.gap.map((g) => (
          <Stack key={g} gap={g}>
            <Text role="overline" tone="secondary">{`gap ${g}`}</Text>
            <Cell>Week 1</Cell>
            <Cell>Week 2</Cell>
          </Stack>
        ))}
      </Stack>
    ),
  },
  {
    name: "Rows: justify",
    render: () => (
      <div className="showcase-stack">
        {stackOptions.justify.map((j) => (
          <Stack key={j} direction="row" justify={j} gap="sm">
            <Cell>Overview</Cell>
            <Cell>{`Syllabus (${j})`}</Cell>
          </Stack>
        ))}
      </div>
    ),
  },
  {
    name: "Rows: align and wrap",
    render: () => (
      <div className="showcase-stack">
        {stackOptions.align.map((a) => (
          <Stack key={a} direction="row" align={a} gap="sm" wrap="wrap">
            <Text role="headline.sm">$49</Text>
            <Text role="body.sm" tone="secondary">{`per month, align ${a}`}</Text>
          </Stack>
        ))}
        <Stack as="ul" direction="row" gap="sm" wrap="wrap" aria-label="Skills">
          {["Python", "SQL", "Statistics", "Data visualization", "Machine learning", "Tableau", "Spreadsheets"].map((s) => (
            <li key={s}>
              <Cell>{s}</Cell>
            </li>
          ))}
        </Stack>
      </div>
    ),
  },
] satisfies Example[];
