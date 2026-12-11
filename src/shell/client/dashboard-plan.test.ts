import { describe, expect, it } from "vitest";
import type { WidgetDef } from "../api/registry-types";
import { dashboardPlan, inTurn, RECENT_LISTS_MAX, STATS_MAX } from "./dashboard-plan";

const widget = (id: string, kind: WidgetDef["kind"]): WidgetDef => ({
  id,
  kind,
  label: id,
  size: "S",
  source: [id],
  action: `${id}.open`,
});
const ids = (ws: readonly { id: string }[]) => ws.map((w) => w.id);
/** Eight owners in sidebar order, as a combined reference declares them: two stats, a list, and a chart for some. */
const OWNERS = ["inventory", "crm", "invoices", "helpdesk", "campaigns", "bi", "tasks", "docs"];
const eight = OWNERS.flatMap((o, n) => [
  widget(`${o}.statA`, "stat"),
  widget(`${o}.statB`, "stat"),
  ...(n % 3 === 1 ? [widget(`${o}.chart`, "chart")] : []),
  widget(`${o}.recent`, "list"),
]);

describe("inTurn", () => {
  it("takes each owner's first item, then each one's second, up to the limit", () => {
    const items = [
      { id: "a.1" },
      { id: "a.2" },
      { id: "a.3" },
      { id: "b.1" },
      { id: "c.1" },
      { id: "c.2" },
    ];
    expect(ids(inTurn(items, 4))).toEqual(["a.1", "b.1", "c.1", "a.2"]);
    expect(ids(inTurn(items, 10))).toEqual(["a.1", "b.1", "c.1", "a.2", "c.2", "a.3"]);
  });

  it("lets a lone owner fill the selection", () => {
    expect(ids(inTurn([{ id: "a.1" }, { id: "a.2" }, { id: "a.3" }], 2))).toEqual(["a.1", "a.2"]);
  });
});

describe("dashboardPlan", () => {
  it("with eight owners: four stats from four owners, the first chart, four lists from the first owners", () => {
    const plan = dashboardPlan(eight);
    expect(plan.stats).toHaveLength(STATS_MAX);
    expect(ids(plan.stats)).toEqual([
      "inventory.statA",
      "crm.statA",
      "invoices.statA",
      "helpdesk.statA",
    ]);
    expect(plan.chart?.id).toBe("crm.chart");
    expect(plan.lists).toHaveLength(RECENT_LISTS_MAX);
    expect(ids(plan.lists)).toEqual([
      "inventory.recent",
      "crm.recent",
      "invoices.recent",
      "helpdesk.recent",
    ]);
  });

  it("with one owner: its stats in order and every list it declares up to the limit", () => {
    const plan = dashboardPlan(eight.filter((w) => w.id.startsWith("crm.")));
    expect(ids(plan.stats)).toEqual(["crm.statA", "crm.statB"]);
    expect(ids(plan.lists)).toEqual(["crm.recent"]);
  });

  it("with two owners of two stats each: both owners' first stats lead the row", () => {
    const plan = dashboardPlan(eight.filter((w) => /^(crm|bi)\./.test(w.id)));
    expect(ids(plan.stats)).toEqual(["crm.statA", "bi.statA", "crm.statB", "bi.statB"]);
  });

  it("shows nothing that was not allowed", () => {
    expect(dashboardPlan([])).toEqual({ stats: [], chart: undefined, lists: [] });
  });
});
