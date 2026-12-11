import { describe, expect, it } from "vitest";
import { blankDraft, draftOf, parseFilter, resolveDefinition } from "./definition";
import { sourceProblem, type ReportSource } from "./source";
import { draft, SOURCE } from "./testing";

describe("resolveDefinition", () => {
  it("resolves a draft into its measure, dimensions and grouped filters", () => {
    const r = resolveDefinition(
      draft({ splitBy: "owner", filters: ["stage:won", "stage:lost", "hot:true", "stage:won"] }),
      SOURCE,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.report.measure.id).toBe("count");
    expect(r.report.splitBy?.id).toBe("owner");
    expect(r.report.filters.map((f) => [f.dimension.id, f.values])).toEqual([
      ["stage", ["won", "lost"]],
      ["hot", ["true"]],
    ]);
  });

  it.each([
    [{ source: "other.deals" }, "unknown-source"],
    [{ measure: "nope" }, "unknown-measure"],
    [{ groupBy: "nope" }, "unknown-group"],
    [{ splitBy: "stage" }, "unknown-split"],
    [{ splitBy: "created" }, "unknown-split"],
    [{ range: "last30" as const, rangeOn: null }, "unknown-range"],
    [{ range: "last30" as const, rangeOn: "stage" }, "unknown-range"],
    [{ filters: ["stage:open"] }, "unknown-filter"],
    [{ filters: ["created:2026-01-01"] }, "unknown-filter"],
    [{ filters: ["hot:maybe"] }, "unknown-filter"],
  ])("refuses %j with %s", (over, problem) => {
    expect(resolveDefinition(draft(over), SOURCE)).toEqual({ ok: false, problem });
  });

  it("refuses a draft for another source than the one given", () => {
    expect(resolveDefinition(draft(), undefined)).toEqual({ ok: false, problem: "unknown-source" });
  });
});

describe("parseFilter", () => {
  it("splits at the first colon only", () => {
    expect(parseFilter("owner:person:1")).toEqual({ dimension: "owner", value: "person:1" });
    expect(parseFilter("nocolon")).toBeNull();
  });
});

describe("draftOf and blankDraft", () => {
  it("reads a stored row as a draft and refuses an unknown chart", () => {
    const row = { ...draft(), filters: ["stage:won"] };
    expect(draftOf(row)).toEqual(row);
    expect(draftOf({ ...row, chart: "pie" })).toBeNull();
  });

  it("reads a whole report row, whose other fields are not the definition's", () => {
    const row = {
      ...draft(),
      id: "r1",
      name: "Pipeline",
      description: null,
      pinned: true,
      result: null,
    };
    expect(draftOf(row)).toEqual(draft());
  });

  it("starts a blank report on the first measure and dimension", () => {
    expect(blankDraft(SOURCE)).toMatchObject({
      measure: "count",
      groupBy: "stage",
      chart: "bar",
      range: "all",
    });
  });
});

describe("sourceProblem", () => {
  it("accepts the test source", () => {
    expect(sourceProblem(SOURCE)).toBeNull();
  });

  it.each<[Partial<ReportSource>, string]>([
    [{ id: "nodot" }, "the id is not <module>.<name>"],
    [{ measures: [] }, "it has no measure"],
    [{ measures: [...SOURCE.measures, SOURCE.measures[0]!] }, "measure count is declared twice"],
    [
      {
        dimensions: SOURCE.dimensions.map((d) =>
          d.kind === "age" ? { ...d, edges: [60, 30] } : d,
        ),
      },
      "dimension aging needs rising edges above zero",
    ],
    [
      { templates: [{ ...SOURCE.templates[0]!, groupBy: "nope" }] },
      "template byStage: nope cannot group",
    ],
    [
      { dimensions: SOURCE.dimensions.map((d) => (d.kind === "ref" ? { ...d, name: "" } : d)) },
      "dimension phase names no column to label by",
    ],
    [
      {
        measures: [
          {
            id: "n",
            label: SOURCE.label,
            op: "sum",
            column: "value",
            format: "number",
            currency: { config: "x.y" },
          },
        ],
      },
      "measure n is not money, so it has no currency",
    ],
    [
      {
        measures: [
          {
            id: "m",
            label: SOURCE.label,
            op: "sum",
            column: "value",
            format: "money",
            minorDigits: 1.5,
          },
        ],
      },
      "measure m needs whole minor digits from 0 to 6",
    ],
    [
      {
        measures: [
          {
            id: "m",
            label: SOURCE.label,
            op: "sum",
            column: "value",
            format: "money",
            minorDigits: "currency",
          },
        ],
      },
      "measure m takes its currency's minor digits but names no currency",
    ],
  ])("explains %j", (over, problem) => {
    expect(sourceProblem({ ...SOURCE, ...over })).toBe(problem);
  });
});
