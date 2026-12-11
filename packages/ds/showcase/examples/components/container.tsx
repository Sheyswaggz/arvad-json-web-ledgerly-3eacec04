import { Container, Surface, Text, containerOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Widths",
    render: () => (
      <>
        {containerOptions.width.map((w) => (
          <Surface key={w} surface="sunken" padding="none" corner="card">
            <Container width={w}>
              <Text as="p" role="body.md">
                {`width ${w}: Learn the fundamentals of data analysis with hands-on projects, graded quizzes and a capstone you can show employers. Most learners finish in three months at ten hours a week.`}
              </Text>
            </Container>
          </Surface>
        ))}
      </>
    ),
  },
  {
    name: "Margins and spacing",
    render: () => (
      <div className="showcase-stack">
        {containerOptions.margin.map((m) => (
          <Surface key={m} surface="sunken" padding="none" corner="card">
            <Container margin={m}>
              <Text as="p" role="body.md">{`margin ${m}: Free shipping on orders over $50.`}</Text>
            </Container>
          </Surface>
        ))}
        {containerOptions.spacing.map((s) => (
          <Surface key={s} surface="sunken" padding="none" corner="card">
            <Container spacing={s}>
              <Text as="p" role="body.md">{`spacing ${s}: Returns are free within 30 days.`}</Text>
            </Container>
          </Surface>
        ))}
      </div>
    ),
  },
] satisfies Example[];
