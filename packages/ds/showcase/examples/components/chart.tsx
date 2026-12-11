import { Chart, Grid } from "../../../src/index.js";
import type { Example } from "../../types.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

export default [
  {
    name: "Bars",
    render: () => (
      <Chart
        kind="bar"
        label="Jobs per month, first half of 2026"
        categories={MONTHS}
        series={[
          { id: "done", label: "Done", values: [42, 38, 51, 47, 55, 61] },
          { id: "quoted", label: "Quoted", values: [18, 22, 19, 25, 21, 24] },
        ]}
      />
    ),
  },
  {
    name: "Lines",
    render: () => (
      <Chart
        kind="line"
        label="Revenue per month, first half of 2026, in pounds"
        categories={MONTHS}
        formatValue={(v) =>
          new Intl.NumberFormat("en-GB", {
            style: "currency",
            currency: "GBP",
            maximumFractionDigits: 0,
          }).format(v)
        }
        series={[
          {
            id: "revenue",
            label: "Revenue",
            values: [18_400, 17_200, 21_900, 20_300, 23_800, 26_100],
          },
        ]}
      />
    ),
  },
  {
    name: "Narrow charts with long value labels",
    render: () => (
      <Grid columns="1/3">
        {[
          {
            id: "deposits",
            label: "Deposits per month, first half of 2026, in dollars",
            values: [9_200, 8_700, 9_950, 9_400, 8_800, 9_600],
          },
          {
            id: "refunds",
            label: "Refunds per month, first half of 2026, in dollars",
            values: [1_200, 950, 1_430, 1_100, 1_320, 990],
          },
          {
            id: "payroll",
            label: "Payroll per month, first half of 2026, in dollars",
            values: [64_000, 66_500, 65_200, 71_800, 70_400, 73_900],
          },
        ].map((s) => (
          <Chart
            key={s.id}
            kind="line"
            label={s.label}
            categories={MONTHS}
            formatValue={(v) =>
              new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                minimumFractionDigits: 2,
              }).format(v)
            }
            series={[
              { id: s.id, label: s.label.split(" per ")[0]!, values: s.values },
            ]}
          />
        ))}
      </Grid>
    ),
  },
  {
    // The app keeps money in cents and formats it in dollars; narrow, the labels shorten the dollars ($40K).
    name: "Money kept in cents",
    render: () => (
      <Chart
        kind="bar"
        label="Payouts per month, first half of 2026, in dollars"
        categories={MONTHS}
        formatValue={(cents) =>
          new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            minimumFractionDigits: 2,
          }).format(cents / 100)
        }
        series={[
          {
            id: "payouts",
            label: "Payouts",
            values: [
              2_150_000, 1_980_000, 2_640_000, 3_120_000, 2_870_000, 3_560_000,
            ],
          },
        ]}
      />
    ),
  },
  {
    // Narrow, long stage names are cut with an ellipsis (the full name on hover and in the table) and twelve
    // months drop every second label, so no two labels touch.
    name: "Long category labels",
    render: () => (
      <Grid columns="1/2">
        <Chart
          kind="bar"
          label="Open deals by stage, this quarter"
          categories={[
            "Qualified",
            "Discovery call",
            "Proposal sent",
            "Negotiation",
            "Upcoming renewal",
            "Closed won",
          ]}
          series={[
            { id: "deals", label: "Deals", values: [24, 18, 14, 9, 6, 11] },
          ]}
        />
        <Chart
          kind="line"
          label="Visits per month, 2026"
          categories={[
            "January",
            "February",
            "March",
            "April",
            "May",
            "June",
            "July",
            "August",
            "September",
            "October",
            "November",
            "December",
          ]}
          series={[
            {
              id: "visits",
              label: "Visits",
              values: [
                310, 290, 340, 360, 410, 380, 350, 330, 420, 460, 440, 500,
              ],
            },
          ]}
        />
      </Grid>
    ),
  },
  {
    name: "Donut",
    render: () => (
      <Chart
        kind="donut"
        label="Jobs by kind, first half of 2026"
        categories={["Repairs", "Installs", "Inspections"]}
        series={[{ id: "jobs", label: "Jobs", values: [168, 74, 52] }]}
      />
    ),
  },
  {
    name: "Loading",
    render: () => (
      <>
        <Chart
          kind="bar"
          label="Jobs per month, first half of 2026"
          categories={[]}
          series={[]}
          state="loading"
        />
        <Chart
          kind="donut"
          label="Jobs by kind, first half of 2026"
          categories={[]}
          series={[]}
          state="loading"
        />
      </>
    ),
  },
] satisfies Example[];
