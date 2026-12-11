import { Card, Grid, Stat, statOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Dashboard row (in cards)",
    render: () => (
      <Grid columns="4" gap="md">
        <Card>
          <Stat label="Active learners" value="12,480" delta={{ value: "8.2%", direction: "up", comparison: "vs last month" }} />
        </Card>
        <Card>
          <Stat label="Completion rate" value="64.5%" delta={{ value: "3.1 pts", direction: "down", comparison: "vs last month" }} />
        </Card>
        <Card>
          <Stat label="Refund requests" value="38" delta={{ value: "12%", direction: "down", sentiment: "positive", comparison: "vs last week" }} />
        </Card>
        <Card>
          <Stat label="Avg. order value" value="$84.20" delta={{ value: "0%", direction: "flat", comparison: "vs last week" }} />
        </Card>
      </Grid>
    ),
  },
  {
    name: "Sizes and alignment",
    render: () => (
      <div className="showcase-row">
        {statOptions.size.map((s) => (
          <Stat key={s} size={s} label={`Revenue (${s})`} value="$1,284,930" delta={{ value: "14.8%", direction: "up" }} description="Fiscal year to date" />
        ))}
        <Stat align="center" size="lg" label="Certificates earned" value="2,316" delta={{ value: "212", direction: "up", comparison: "this week" }} />
      </div>
    ),
  },
  {
    name: "Loading",
    render: () => (
      <Grid columns="4" gap="md">
        <Card>
          <Stat label="Active learners" state="loading" />
        </Card>
        <Card>
          <Stat label="Open invoices" state="loading" loadingDelta={false} />
        </Card>
        <Card>
          <Stat label="Completion rate" value="64.5%" delta={{ value: "3.1 pts", direction: "down", comparison: "vs last month" }} />
        </Card>
        {statOptions.size.map((s) => (
          <Card key={s}>
            <Stat size={s} label={`Revenue (${s})`} state="loading" description="Fiscal year to date" />
          </Card>
        ))}
      </Grid>
    ),
  },
] satisfies Example[];
