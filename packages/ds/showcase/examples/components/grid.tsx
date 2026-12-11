import { Card, Grid, gridOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const MODULES = ["Foundations", "Data cleaning", "Exploration", "Modelling", "Evaluation", "Deployment", "Ethics", "Capstone", "Interviews", "Portfolio", "Review", "Certificate"];

export default [
  {
    name: "Columns",
    render: () => (
      <div className="showcase-stack" data-wide="">
        {gridOptions.columns.map((n) => (
          <Grid key={n} columns={n} gap="sm">
            {MODULES.slice(0, Math.max(...n.split("/").map(Number), 2)).map((m, i) => (
              <Card key={m} headingLevel={4} title={n.includes("/") && i === 0 ? `${i + 1} (${n})` : String(i + 1)} description={Number(n.split("/").at(-1)) <= 4 ? m : undefined} />
            ))}
          </Grid>
        ))}
      </div>
    ),
  },
  {
    name: "Gaps",
    render: () => (
      <div className="showcase-row">
        {gridOptions.gap.map((g) => (
          <Grid key={g} columns="2" gap={g}>
            {["Enrolled", "Completed", "In progress", "Certificates"].map((m) => (
              <Card key={m} headingLevel={4} title={m} />
            ))}
          </Grid>
        ))}
      </div>
    ),
  },
] satisfies Example[];
