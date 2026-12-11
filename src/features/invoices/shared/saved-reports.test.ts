import { describe, expect, it } from "vitest";
import { resolveDefinition } from "../../../domains/reports/shared/definition";
import { reportSources } from "./report-sources";
import { invoicesSavedReports } from "./saved-reports";

describe("the invoices module's seeded reports", () => {
  it.each(invoicesSavedReports.map((r) => [r.name, r] as const))(
    "%s resolves against the module's sources",
    (_name, r) => {
      const source = reportSources.find((s) => s.id === r.source);
      expect(source).toBeDefined();
      if (!source) return;
      const resolved = resolveDefinition(
        {
          source: r.source,
          measure: r.measure,
          groupBy: r.groupBy,
          bucket: r.bucket ?? "month",
          splitBy: r.splitBy ?? null,
          filters: [...(r.filters ?? [])],
          range: r.range ?? "all",
          rangeOn: r.rangeOn ?? null,
          chart: r.chart ?? "bar",
          sort: r.sort ?? "natural",
        },
        source,
      );
      expect(resolved.ok ? null : resolved.problem).toBeNull();
    },
  );

  it("covers both sources and pins one report", () => {
    expect(new Set(invoicesSavedReports.map((r) => r.source))).toEqual(
      new Set(reportSources.map((s) => s.id)),
    );
    expect(invoicesSavedReports.filter((r) => r.pinned)).toHaveLength(1);
  });
});
