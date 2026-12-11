import { Card, Grid, GridItem, gridItemOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const TILES = ["Open deals", "Won this month", "Average deal", "Win rate"];

export default [
  {
    name: "Spans on a twelve-column grid",
    render: () => (
      <>
        <Grid columns="1/12" gap="md" data-row="tiles">
          {TILES.map((t) => (
            <GridItem key={t} span="3" spanMedium="6">
              <Card
                headingLevel={4}
                title={t}
                description="3 columns, 6 from 600 to 1024 px"
              />
            </GridItem>
          ))}
        </Grid>
        <Grid columns="1/12" gap="md" data-row="stage">
          <GridItem span="8">
            <Card
              headingLevel={4}
              title="Stage"
              description="8 columns: two thirds of the row"
            />
          </GridItem>
          <GridItem span="4">
            <Card
              headingLevel={4}
              title="Chat and people"
              description="4 columns: one third"
            />
          </GridItem>
        </Grid>
        <Grid columns="1/12" gap="md" data-row="halves">
          <GridItem span="6">
            <Card
              headingLevel={4}
              title="Pipeline by stage"
              description="6 columns"
            />
          </GridItem>
          <GridItem span="6">
            <Card
              headingLevel={4}
              title="Revenue per month"
              description="6 columns"
            />
          </GridItem>
          <GridItem span="12">
            <Card
              headingLevel={4}
              title="Recent activity"
              description="12 columns: the whole row"
            />
          </GridItem>
        </Grid>
      </>
    ),
  },
  {
    name: "Every span",
    render: () => (
      <>
        <Grid columns="1/12" gap="sm">
          {gridItemOptions.span.map((n) => (
            <GridItem key={n} span={n}>
              <Card headingLevel={4} title={n} />
            </GridItem>
          ))}
        </Grid>
      </>
    ),
  },
] satisfies Example[];
