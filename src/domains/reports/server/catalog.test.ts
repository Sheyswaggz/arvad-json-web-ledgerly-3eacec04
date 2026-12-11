// Every report source the app's modules offer names a table of the app and columns that table has, of a kind its
// use needs, and every template resolves: a module's mistake fails here rather than as an unknown-source run.
import { getTableColumns } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import en from "../../../translations/en.json";
import { REPORT_SOURCES } from "../shared/catalog";
import { resolveDefinition } from "../shared/definition";
import { refTable, sourceTable } from "./query";

const messages: Record<string, string> = en;

describe.each(REPORT_SOURCES.map((s) => [s.id, s] as const))(
  "the report source %s",
  (_id, source) => {
    const { table, column } = sourceTable(source);
    const types = getTableColumns(table) as Record<
      string,
      { dataType: string; columnType: string }
    >;
    const kind = (name: string) => types[name]?.dataType;

    it("has the workspace column its rows are scoped by", () => {
      expect(() => column("workspaceId")).not.toThrow();
      if (source.owner === "workspace-user") expect(() => column("userId")).not.toThrow();
    });

    it("measures numbers and spans dates", () => {
      for (const m of source.measures) {
        if (m.op === "span") expect([kind(m.from), kind(m.to)]).toEqual(["date", "date"]);
        else if (m.op !== "count") expect(kind(m.column)).toBe("number");
      }
    });

    it("groups by columns of the dimension's kind", () => {
      for (const d of source.dimensions) {
        expect(() => column(d.column)).not.toThrow();
        if (d.kind === "date" || d.kind === "age") expect(kind(d.column)).toBe("date");
        if (d.kind === "boolean") expect(kind(d.column)).toBe("boolean");
        if (d.kind === "enum" || d.kind === "person" || d.kind === "ref")
          expect(kind(d.column)).toBe("string");
      }
    });

    it("references tables of the workspace, named and ordered by their own columns", () => {
      for (const d of source.dimensions) {
        if (d.kind !== "ref") continue;
        const ref = refTable(source, d);
        for (const c of ["id", "workspaceId", d.name, ...(d.order ?? [])])
          expect(() => ref.column(c), `${d.id}: ${c}`).not.toThrow();
      }
    });

    it("reads money's currency from a text column when it names one", () => {
      for (const m of source.measures)
        if (m.op !== "count" && m.op !== "span" && m.currency && "column" in m.currency)
          expect(kind(m.currency.column)).toBe("string");
    });

    it("labels everything from the app's copy", () => {
      const keys = [
        source.label,
        source.description,
        source.module,
        ...source.measures.map((m) => m.label),
        ...source.dimensions.flatMap((d) => [
          d.label,
          ...(d.kind === "enum" ? Object.values(d.values) : []),
          ...(d.kind === "boolean" ? [d.yes, d.no] : []),
        ]),
        ...source.templates.flatMap((t) => [t.name, t.description]),
      ];
      expect(keys.filter((k) => !(k in messages))).toEqual([]);
    });

    it("suggests templates that resolve", () => {
      for (const t of source.templates) {
        const r = resolveDefinition(
          {
            source: source.id,
            measure: t.measure,
            groupBy: t.groupBy,
            bucket: t.bucket ?? "month",
            splitBy: t.splitBy ?? null,
            filters: [...(t.filters ?? [])],
            range: t.range ?? "all",
            rangeOn: t.rangeOn ?? null,
            chart: t.chart,
            sort: "natural",
          },
          source,
        );
        expect(r.ok ? null : r.problem).toBeNull();
      }
    });
  },
);

describe("the source catalogue", () => {
  it("holds each id once", () => {
    const ids = REPORT_SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
