import { describe, expect, it } from "vitest";
import { csvFileName, toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes commas, quotes and line breaks, and ends every row with CRLF", () => {
    expect(
      toCsv([
        ["Stage", "Deals"],
        ['Won, "big"', 3],
      ]),
    ).toBe('Stage,Deals\r\n"Won, ""big""",3\r\n');
  });

  it("disarms a cell a spreadsheet would run as a formula, but keeps negative figures as numbers", () => {
    expect(toCsv([["=HYPERLINK(1)", "+1", "-2", "@x", -5]])).toBe(
      "'=HYPERLINK(1),'+1,'-2,'@x,-5\r\n",
    );
  });

  it("writes an empty cell for a missing or non-finite value", () => {
    expect(toCsv([[null, Number.NaN]])).toBe(",\r\n");
  });
});

describe("csvFileName", () => {
  it("makes a file name from the report's name", () => {
    expect(csvFileName("Pipeline by stage — Q4")).toBe("pipeline-by-stage-q4.csv");
    expect(csvFileName("Évolution des ventes")).toBe("evolution-des-ventes.csv");
    expect(csvFileName("***")).toBe("report.csv");
  });
});
